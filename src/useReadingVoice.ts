import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import { prepareSound } from './play-clip';
import { recordedPrompt } from './spoken-library';
import { listeningAllowed, listeningAttempt, SILENCE_MS, type ListeningState } from './listening-state';
import type { Clip } from './audio-plan';
import type { Follow } from './read-with-me';

type NativeRecognizer = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
type VoiceStatus = 'idle' | 'requesting' | 'listening';
type CaptureState = { status: VoiceStatus; feedback: ListeningState; highlights: number[] };
const quiet: CaptureState = { status: 'idle', feedback: 'off', highlights: [] };
type VoiceState = CaptureState & {
  error: string;
  speaking: boolean;
  spokenCharIndex: number | null;
  /** The recording that started last, so the button for that line can show that it is playing. */
  now?: Clip;
  /** Why this device cannot listen, for a grown-up. */
  trouble?: MicTrouble;
};
export type MicTrouble = 'access' | 'dictation';
/** These do not go away by trying again. Everything else is a quiet moment or a hiccup. */
const troubles: Record<string, MicTrouble> = { 'not-allowed': 'access', 'service-not-allowed': 'dictation', 'language-not-supported': 'dictation' };
/** The shortest wait before the microphone opens again, and how many times in a row it may close at once. */
const AGAIN_MS = 300, AT_ONCE_MS = 1_500, MOST_AT_ONCE = 3;

/** `auto` is for sound a screen starts by itself: if the device stays silent, nothing is said about it. `ended` runs only when the recording plays to its end. */
export type PlayOptions = { auto?: boolean; ended?: () => void };

export type ReadingVoice = VoiceState & {
  /** With follow, words are recognized on this device only and the page keeps the reader's place. */
  start: (passage: string, follow?: Follow | null) => Promise<void>;
  /** False while the microphone or another recording still owns the audio session. */
  stop: () => Promise<boolean>;
  reset: () => void;
  speak: (text: string | string[], rate?: number, language?: string) => Promise<void>;
  playRecording: (clips: Clip[], rate?: number, options?: PlayOptions) => Promise<void>;
};

type BrowserResult = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type BrowserRecognizer = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: { resultIndex: number; results: ArrayLike<BrowserResult> }) => void) | null;
  start: () => void;
  abort: () => void;
};
type BrowserConstructor = new () => BrowserRecognizer;
type ListeningSession = {
  closed: boolean;
  accepting: boolean;
  ended: Promise<void>;
  close: () => void;
  abort: () => void;
  native: NativeRecognizer | null;
};
type Playback = { owner: symbol; cancel: () => Promise<void> };

// Hold one audio session across the reader, activities and modals.
// Share their ownership across hook instances, including a vocabulary modal.
let activeSession: ListeningSession | null = null;
let activePlayback: Playback | null = null;
let operationQueue: Promise<unknown> = Promise.resolve();

function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const next = operationQueue.then(operation, operation);
  operationQueue = next.catch(() => undefined);
  return next;
}

function browserConstructor(): BrowserConstructor | null {
  if (!listeningAllowed(Platform.OS)) return null;
  const browser = globalThis as unknown as {
    SpeechRecognition?: BrowserConstructor;
    webkitSpeechRecognition?: BrowserConstructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition ?? null;
}

function nativeRecognizer(): NativeRecognizer | null {
  if (Platform.OS === 'web') return null;
  try {
    // An optional lookup keeps Expo Go and a preview without this custom native
    // module usable. Importing the package's native entry point would throw.
    return requireOptionalNativeModule<NativeRecognizer>('ExpoSpeechRecognition');
  } catch {
    return null;
  }
}

/** Whether this phone or tablet can recognize speech without sending sound anywhere. */
export function listensOnDevice(): boolean {
  try { return !!nativeRecognizer()?.supportsOnDeviceRecognition(); } catch { return false; }
}

export type MicrophoneAccess = 'ready' | 'ask' | 'blocked' | 'none';
const access = (answer: { granted: boolean; canAskAgain?: boolean }): MicrophoneAccess => answer.granted ? 'ready' : answer.canAskAgain === false ? 'blocked' : 'ask';

/** What this device already allows. Nobody is asked. */
export async function microphoneAccess(): Promise<MicrophoneAccess> {
  try { const native = nativeRecognizer(); return native ? access(await native.getPermissionsAsync()) : 'none'; } catch { return 'none'; }
}

/** The device's own question, while the grown-up who turned listening on is still holding it. */
export async function askForMicrophone(): Promise<MicrophoneAccess> {
  try { const native = nativeRecognizer(); return native ? access(await native.requestPermissionsAsync()) : 'none'; } catch { return 'none'; }
}

function within(promise: Promise<unknown>, milliseconds: number): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), milliseconds);
    promise.then(
      () => { clearTimeout(timer); resolve(true); },
      () => { clearTimeout(timer); resolve(false); },
    );
  });
}

async function finishListening(session: ListeningSession): Promise<boolean> {
  if (session.closed) return true;
  session.accepting = false;
  try { session.abort(); } catch { /* Wait for an in-flight end event. */ }
  if (await within(session.ended, 1200)) return true;
  try { session.abort(); } catch { /* A closed native recognizer can throw here. */ }
  if (await within(session.ended, 400)) return true;
  // Native state can establish closure even if an OS interruption lost 'end'.
  // A browser instance has no equivalent state query: retain the microphone
  // lock until its end event, rather than risk overlapping capture and playback.
  if (session.native) {
    let inactive = false;
    try {
      await within(session.native.getStateAsync().then((state) => { inactive = state === 'inactive'; }), 300);
    } catch { /* Do not release the microphone lock without a confirmed stop. */ }
    if (inactive) session.close();
  }
  return session.closed;
}

function makeSession(
  native: NativeRecognizer | null,
  callbacks: {
    started: () => void;
    result: (guesses: string[], final: boolean) => void;
    error: (code: string) => void;
    ended: () => void;
  },
  follow?: Follow | null,
): { session: ListeningSession; begin: () => void } {
  let resolveEnd!: () => void;
  let cleanUp = () => {};
  const session: ListeningSession = {
    native, closed: false, accepting: true,
    ended: new Promise<void>((resolve) => { resolveEnd = resolve; }),
    abort: () => {},
    close: () => {
      if (session.closed) return;
      session.closed = true;
      session.accepting = false;
      cleanUp();
      if (activeSession === session) activeSession = null;
      resolveEnd();
      callbacks.ended();
    },
  };
  const mayDeliver = () => !session.closed && session.accepting && activeSession === session;

  if (native) {
    const listeners = [
      native.addListener('start', () => { if (mayDeliver()) callbacks.started(); }),
      native.addListener('end', session.close),
      native.addListener('error', event => { if (mayDeliver()) callbacks.error(event.error); }),
      // A quiet stretch is part of reading along. The page decides when it has been long enough.
      native.addListener('nomatch', () => { if (!follow && mayDeliver()) callbacks.error('no-match'); }),
      native.addListener('result', event => {
        if (mayDeliver()) callbacks.result(event.results.map(result => result.transcript), event.isFinal);
      }),
    ];
    cleanUp = () => listeners.forEach((listener) => listener.remove());
    session.abort = () => native.abort();
    return {
      session,
      begin: () => native.start({
        lang: 'en-US', interimResults: true, maxAlternatives: follow ? 5 : 1,
        ...(follow ? { requiresOnDeviceRecognition: true, contextualStrings: follow.hints } : {}),
        continuous: Platform.OS !== 'android' || Number(Platform.Version) >= 33,
        addsPunctuation: false,
        // The package's own setting turns off the iPhone's automatic volume, so a soft voice arrives too quiet to recognize.
        iosCategory: { category: 'playAndRecord', categoryOptions: ['defaultToSpeaker', 'allowBluetooth'], mode: 'default' },
        iosTaskHint: 'dictation',
        recordingOptions: { persist: false },
      }),
    };
  }

  const Constructor = browserConstructor();
  if (!Constructor) throw new Error('unsupported');
  const recognition = new Constructor();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = true;
  recognition.maxAlternatives = follow ? 5 : 1;
  recognition.onstart = () => { if (mayDeliver()) callbacks.started(); };
  recognition.onerror = event => { if (mayDeliver()) callbacks.error(event.error); };
  recognition.onend = session.close;
  recognition.onresult = event => {
    if (!mayDeliver()) return;
    const results = Array.from(event.results);
    const guess = (choice: number) => results.map(result => (result[choice] ?? result[0])?.transcript ?? '').join(' ');
    const choices = follow ? Math.max(1, ...results.map(result => result.length)) : 1;
    callbacks.result(Array.from({ length: choices }, (_, i) => guess(i)), results.every(r => r.isFinal));
  };
  cleanUp = () => {
    recognition.onstart = recognition.onend = recognition.onerror = recognition.onresult = null;
  };
  session.abort = () => recognition.abort();
  return { session, begin: () => recognition.start() };
}

export function useReadingVoice(contextKey: string): ReadingVoice {
  const owner = useRef(Symbol('reading-voice')).current;
  const mounted = useRef(true);
  const backgrounded = useRef(false);
  const epoch = useRef(0);
  const action = useRef(0);
  const sessionRef = useRef<ListeningSession | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [state, setState] = useState<VoiceState>({ ...quiet, error: '', speaking: false, spokenCharIndex: null });
  const stateRef = useRef(state);

  const update = useCallback((patch: Partial<VoiceState>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    if (mounted.current) setState(stateRef.current);
  }, []);

  const reset = useCallback(() => {
    clearTimeout(timer.current);
    action.current += 1;
    epoch.current += 1;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session && !session.closed) {
      session.accepting = false;
      void finishListening(session);
    }
    if (activePlayback?.owner === owner) void activePlayback.cancel().catch(() => undefined);
    update({ ...quiet, speaking: false, spokenCharIndex: null, error: '' });
  }, [owner, update]);

  useEffect(() => {
    mounted.current = true;
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') backgrounded.current = false;
      if (next === 'background' || (next === 'inactive' && (sessionRef.current || activePlayback?.owner === owner))) {
        backgrounded.current = true;
        reset();
      }
    });
    const visibility = () => {
      if (typeof document === 'undefined') return;
      backgrounded.current = document.hidden;
      if (document.hidden) reset();
    };
    const pageShow = () => { backgrounded.current = document.hidden; };
    const pageHide = () => { backgrounded.current = true; reset(); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', visibility);
      globalThis.addEventListener?.('pagehide', pageHide);
      globalThis.addEventListener?.('pageshow', pageShow);
    }
    return () => {
      mounted.current = false;
      reset();
      appState.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', visibility);
        globalThis.removeEventListener?.('pagehide', pageHide);
        globalThis.removeEventListener?.('pageshow', pageShow);
      }
    };
  }, [reset, owner]);

  useEffect(() => { reset(); }, [contextKey, reset]);

  const start = useCallback(async (passage: string, follow?: Follow | null) => {
    if (!listeningAllowed(Platform.OS) || backgrounded.current || !mounted.current) return;
    if (stateRef.current.status !== 'idle' && stateRef.current.feedback !== 'unsure') return;
    // Retry invalidates the old attempt before awaiting permission or the audio lock.
    const token = ++action.current;
    const current = () => mounted.current && !backgrounded.current && token === action.current;
    clearTimeout(timer.current);
    const previous = sessionRef.current;
    if (previous) previous.accepting = false;
    update({ ...quiet, status: 'requesting', error: '', trouble: undefined });
    const stopped = (trouble?: MicTrouble) => {
      if (!current()) return;
      clearTimeout(timer.current);
      update({ ...quiet, feedback: 'stopped', trouble });
    };
    const native = nativeRecognizer();
    // Read With Me never falls back to a service that sends sound away.
    if (follow && !listensOnDevice()) return stopped();
    try {
      if (previous && !(await serialized(() => finishListening(previous)))) return stopped();
      if (!current()) return;
      if (Platform.OS !== 'web') {
        if (!native?.isRecognitionAvailable()) return stopped('dictation');
        const permission = await native.requestPermissionsAsync();
        if (!current()) return;
        if (!permission.granted) return stopped('access');
        if (AppState.currentState === 'inactive' || AppState.currentState === 'background') return stopped();
      }
      await serialized(async () => {
        if (!current()) return;
        if (activeSession && !(await finishListening(activeSession))) return stopped();
        if (!current()) return;
        if (activePlayback) await activePlayback.cancel();
        if (!current()) return;
        const attempt = listeningAttempt(passage, Date.now());
        // Set again each time the phone closes the microphone in the middle of a page.
        let session: ListeningSession, begin: () => void, openedAt = 0, atOnce = 0, reopening: ListeningSession | undefined, over = false;
        const interrupt = (trouble?: MicTrouble) => {
          if (!current() || !session.accepting) return;
          // Closed on purpose, so it stays closed.
          over = true;
          stopped(trouble);
          // Some platforms emit an error without a matching end event.
          void finishListening(session);
        };
        const refresh = () => {
          if (!current() || !session.accepting) return;
          const now = Date.now();
          if (follow) {
            const next = follow.look(now);
            const { at, started } = follow.view();
            if (at >= 0 && !next) return interrupt();
            clearTimeout(timer.current);
            if (at < 0) {
              // The page is finished. Close the microphone without a message.
              update({ ...quiet });
              void finishListening(session);
              return;
            }
            update({ status: 'listening', feedback: started ? 'following' : 'off', highlights: [] });
            timer.current = setTimeout(refresh, Math.max(50, next - now));
            return;
          }
          const { state, indices, next } = attempt.snapshot(now);
          if (state === 'stopped') return interrupt();
          update({ status: 'listening', feedback: state, highlights: indices });
          clearTimeout(timer.current);
          timer.current = setTimeout(refresh, next - now);
        };
        /** An iPhone ends a turn after a few quiet seconds or a finished phrase. A child is often still reading, so listen again. */
        const again = (closing: ListeningSession) => {
          if (reopening === closing) return true;
          if (over || !follow?.steady || !current() || session !== closing || follow.view().at < 0) return false;
          atOnce = Date.now() - openedAt < AT_ONCE_MS ? atOnce + 1 : 0;
          if (atOnce >= MOST_AT_ONCE) return false;
          reopening = closing;
          closing.accepting = false;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => void serialized(async () => {
            if (!current() || session !== closing) return;
            if (!(await finishListening(closing))) return stopped();
            if (!current()) return;
            open(true);
          }).catch(() => stopped()), AGAIN_MS);
          return true;
        };
        const open = (reopened: boolean) => {
        const made = makeSession(native, {
          started: () => { follow?.resume(Date.now(), reopened); refresh(); },
          result: (guesses, final) => {
            if (!current()) return;
            if (follow) follow.hear(guesses, final, Date.now());
            else attempt.receive(guesses[0] ?? '', final, Date.now());
            refresh();
          },
          error: code => { if (troubles[code] || !again(made.session)) interrupt(troubles[code]); },
          ended: () => {
            if (sessionRef.current !== made.session) return;
            sessionRef.current = null;
            if (!current() || over || again(made.session)) return;
            clearTimeout(timer.current);
            if (follow && follow.view().at < 0) return;
            if (stateRef.current.feedback === 'unsure' && attempt.snapshot(Date.now(), 'ended').state === 'unsure') {
              update({ status: 'idle' });
            } else stopped();
          },
        }, follow);
        ({ session, begin } = made);
        openedAt = Date.now();
        sessionRef.current = session;
        activeSession = session;
        // A failed start can also arrive without any event at all.
        timer.current = setTimeout(() => interrupt(), SILENCE_MS);
        try { begin(); } catch { session.close(); }
        };
        open(false);
      });
    } catch {
      stopped();
    }
  }, [update]);

  const stop = useCallback(async () => {
    const token = ++action.current;
    clearTimeout(timer.current);
    const session = sessionRef.current;
    if (session) session.accepting = false;
    update({ ...quiet, error: '' });
    try {
      return await serialized(async () => {
        const closed = !session || await finishListening(session);
        if (activePlayback?.owner === owner) await activePlayback.cancel();
        const ready = closed && !activeSession && !activePlayback;
        if (token === action.current) update({ speaking: false, spokenCharIndex: null });
        return ready && token === action.current;
      });
    } catch {
      if (token === action.current) update({ speaking: false, error: 'Audio is still stopping. Please try again in a moment.' });
      return false;
    }
  }, [owner, update]);

  const playRecording = useCallback(async (clips: Clip[], rate = .82, options?: PlayOptions) => {
    if (!mounted.current || backgrounded.current || (options?.auto && !clips.length)) return;
    const problem = (text: string) => options?.auto ? '' : text;
    // The browser must see the gesture even if the microphone takes time to close.
    clearTimeout(timer.current);
    update({ ...quiet, error: '' });
    const play = clips.length ? prepareSound() : null;
    const token = ++action.current;
    const currentEpoch = epoch.current;
    const current = () => mounted.current && !backgrounded.current && token === action.current && currentEpoch === epoch.current;
    try { await serialized(async () => {
      if (!current()) return;
      if (activeSession && !(await finishListening(activeSession))) {
        if (current()) update({ status: 'idle', error: problem('Audio is still stopping. Please try again in a moment.') });
        return;
      }
      if (activePlayback) await activePlayback.cancel();
      if (!current()) return;
      if (!play) {
        update({ status: 'idle', speaking: false, spokenCharIndex: null, error: 'No recording for this text yet. Try reading it together.' });
        return;
      }
      update({ status: 'idle', speaking: true, spokenCharIndex: null, error: '', now: clips[0] });
      let finished = false;
      let cancel: () => void = () => {};
      const done = (error = '') => {
        if (finished) return;
        finished = true;
        if (activePlayback === playback) activePlayback = null;
        if (currentEpoch === epoch.current) update({ speaking: false, spokenCharIndex: null, error });
      };
      const playback: Playback = { owner, cancel: async () => {
        try { cancel(); } finally { done(); }
      }};
      activePlayback = playback;
      const fail = () => done(problem('Audio couldn’t play. Check your volume and connection, then tap to retry.'));
      try {
        cancel = play(clips, rate, {
          position: char => { if (!finished && current()) update({ spokenCharIndex: char }); },
          end: () => { const whole = !finished && current(); done(); if (whole) options?.ended?.(); }, fail,
        });
      } catch { fail(); }
    }); } catch {
      if (current()) update({ status: 'idle', speaking: false, error: problem('Audio is still stopping. Please try again in a moment.') });
    }
  }, [owner, update]);

  const speak = useCallback((text: string | string[], rate = .82) =>
    playRecording(recordedPrompt(text), rate), [playRecording]);

  return { ...state, start, stop, reset, speak, playRecording };
}

/** Plays a card's own line once, as soon as the card opens. A line without a recording stays quiet. */
export function useOpeningLine(voice: ReadingVoice, card: string, line: string | string[], rate: number, on = true) {
  const say = useEffectEvent(() => { void voice.playRecording(recordedPrompt(line), rate, { auto: true }); });
  useEffect(() => { if (on) say(); }, [card, on]);
}
