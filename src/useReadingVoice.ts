import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';
import * as Speech from 'expo-speech';

type NativeRecognizer = typeof import('expo-speech-recognition').ExpoSpeechRecognitionModule;
type VoiceStatus = 'idle' | 'requesting' | 'listening';
type VoiceState = {
  supported: boolean;
  status: VoiceStatus;
  transcript: string;
  error: string;
  speaking: boolean;
  spokenCharIndex: number | null;
};

export type ReadingVoice = VoiceState & {
  start: () => Promise<void>;
  /** False while the microphone or device voice still owns the audio session. */
  stop: () => Promise<boolean>;
  reset: () => void;
  speak: (text: string, rate?: number, language?: string) => Promise<void>;
};

type BrowserResult = { isFinal: boolean; 0?: { transcript: string } };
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
  stop: () => void;
  abort: () => void;
};
type BrowserConstructor = new () => BrowserRecognizer;
type ListeningSession = {
  owner: symbol;
  closed: boolean;
  accepting: boolean;
  ended: Promise<void>;
  close: () => void;
  stop: () => void;
  abort: () => void;
  native: NativeRecognizer | null;
};
type Playback = { owner: symbol; cancel: () => Promise<void> };

// The native recognizer and text-to-speech engine are process-wide resources.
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

function availability(): { supported: boolean; reason: string } {
  if (Platform.OS === 'web') {
    const supported = !!browserConstructor();
    return {
      supported,
      reason: supported ? '' : 'Listening is not available in this browser. You can still read and use word help.',
    };
  }
  const native = nativeRecognizer();
  if (!native) {
    return {
      supported: false,
      reason: 'This preview does not include voice listening. Use a development build instead of Expo Go, or keep reading without the microphone.',
    };
  }
  try {
    const supported = native.isRecognitionAvailable();
    return {
      supported,
      reason: supported ? '' : 'Speech recognition is not available on this device. You can still read and use word help.',
    };
  } catch {
    return { supported: false, reason: 'Listening is unavailable right now. You can keep reading without the microphone.' };
  }
}

const join = (...parts: string[]) => parts.map((part) => part.trim()).filter(Boolean).join(' ');
const comparable = (text: string) => text.toLowerCase().replace(/[.,!?;:]/g, '').replace(/\s+/g, ' ').trim();

function errorMessage(code: string): string {
  switch (code) {
    case 'not-allowed':
      return 'Microphone or speech access is off. Enable it in your device or browser settings, or read without the microphone.';
    case 'service-not-allowed':
    case 'language-not-supported':
      return 'English speech recognition is unavailable on this device. You can continue reading without the microphone.';
    case 'network':
      return 'Listening lost its connection. Check your internet connection and tap Listen to try again.';
    case 'audio-capture':
      return 'The microphone is unavailable. Close other apps using it, or continue reading without it.';
    case 'no-speech':
    case 'speech-timeout':
      return 'I did not hear any words. Tap Listen when you are ready to read.';
    case 'busy':
    case 'too-many-requests':
      return 'The microphone needs a moment. Please try Listen again shortly.';
    case 'interrupted':
      return 'Listening was interrupted. Tap Listen when you are ready to continue.';
    case 'aborted':
      return '';
    default:
      return 'Listening paused unexpectedly. Try Listen again, or keep reading without the microphone.';
  }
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

async function finishListening(session: ListeningSession, abort = false): Promise<boolean> {
  if (session.closed) return true;
  if (abort) session.accepting = false;
  try { abort ? session.abort() : session.stop(); } catch { /* Wait for an in-flight end event. */ }
  if (await within(session.ended, 1200)) return true;
  session.accepting = false;
  try { session.abort(); } catch { /* A closed native recognizer can throw here. */ }
  if (await within(session.ended, 400)) return true;
  // Native state can establish closure even if an OS interruption lost 'end'.
  // A browser instance has no equivalent state query: retain the microphone
  // lock until its end event, rather than risk overlapping capture and TTS.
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
  owner: symbol,
  native: NativeRecognizer | null,
  callbacks: {
    started: () => void;
    transcript: (finalText: string, interimText: string) => void;
    error: (code: string) => void;
    ended: () => void;
  },
): { session: ListeningSession; begin: () => void } {
  let resolveEnd!: () => void;
  let cleanUp = () => {};
  const session: ListeningSession = {
    owner, native, closed: false, accepting: true,
    ended: new Promise<void>((resolve) => { resolveEnd = resolve; }),
    stop: () => {}, abort: () => {},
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
    let finalText = '';
    let lastFinal = '';
    let interimSinceFinal = false;
    const listeners = [
      native.addListener('start', () => { if (mayDeliver()) callbacks.started(); }),
      native.addListener('end', session.close),
      native.addListener('error', (event) => { if (mayDeliver()) callbacks.error(event.error); }),
      native.addListener('result', (event) => {
        if (!mayDeliver()) return;
        const text = event.results[0]?.transcript.trim() ?? '';
        if (!text) return;
        const normalized = comparable(text);
        const committed = comparable(finalText);
        // Some recognizers revise a cumulative utterance; others emit each
        // utterance separately. Never append the already-committed prefix.
        const cumulative = committed.length > 0 && normalized.startsWith(`${committed} `);
        if (event.isFinal) {
          if (normalized === lastFinal && !interimSinceFinal) return;
          if (normalized !== committed) {
            finalText = cumulative ? text : join(finalText, text);
          }
          lastFinal = normalized;
          interimSinceFinal = false;
          callbacks.transcript(finalText, '');
        } else {
          interimSinceFinal = true;
          // Keep the confirmed prefix when a cumulative hypothesis is revised.
          // Only the new suffix is provisional, so an interrupted hypothesis
          // cannot erase words that were finalized earlier in the session.
          if (cumulative || normalized === committed) {
            const suffix = text.split(/\s+/).slice(finalText.split(/\s+/).length).join(' ');
            callbacks.transcript(finalText, suffix);
          }
          else callbacks.transcript(finalText, text);
        }
      }),
    ];
    cleanUp = () => listeners.forEach((listener) => listener.remove());
    session.stop = () => native.stop();
    session.abort = () => native.abort();
    return {
      session,
      begin: () => native.start({
        lang: 'en-US', interimResults: true, maxAlternatives: 1,
        continuous: Platform.OS !== 'android' || Number(Platform.Version) >= 33,
        addsPunctuation: false,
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
  recognition.maxAlternatives = 1;
  const results = new Map<number, { final: boolean; text: string }>();
  recognition.onstart = () => { if (mayDeliver()) callbacks.started(); };
  recognition.onerror = (event) => { if (mayDeliver()) callbacks.error(event.error); };
  recognition.onend = session.close;
  recognition.onresult = (event) => {
    if (!mayDeliver()) return;
    for (let index = event.resultIndex; index < event.results.length; index += 1) {
      const result = event.results[index];
      results.set(index, { final: result.isFinal, text: result[0]?.transcript ?? '' });
    }
    for (const index of results.keys()) {
      if (index >= event.results.length) results.delete(index);
    }
    const ordered = [...results.entries()].sort(([left], [right]) => left - right).map(([, result]) => result);
    callbacks.transcript(
      join(...ordered.filter((result) => result.final).map((result) => result.text)),
      join(...ordered.filter((result) => !result.final).map((result) => result.text)),
    );
  };
  cleanUp = () => {
    recognition.onstart = recognition.onend = recognition.onerror = recognition.onresult = null;
    results.clear();
  };
  session.stop = () => recognition.stop();
  session.abort = () => recognition.abort();
  return { session, begin: () => recognition.start() };
}

export function useReadingVoice(contextKey: string): ReadingVoice {
  const owner = useRef(Symbol('reading-voice')).current;
  const mounted = useRef(true);
  const backgrounded = useRef(false);
  const epoch = useRef(0);
  const action = useRef(0);
  const committed = useRef('');
  const sessionRef = useRef<ListeningSession | null>(null);
  const [state, setState] = useState<VoiceState>(() => {
    const available = availability();
    return { supported: available.supported, status: 'idle', transcript: '', error: available.reason, speaking: false, spokenCharIndex: null };
  });
  const stateRef = useRef(state);

  const update = useCallback((patch: Partial<VoiceState>) => {
    stateRef.current = { ...stateRef.current, ...patch };
    if (mounted.current) setState(stateRef.current);
  }, []);

  const cancel = useCallback((clear: boolean) => {
    action.current += 1;
    epoch.current += 1;
    const session = sessionRef.current;
    sessionRef.current = null;
    if (session && !session.closed) {
      session.accepting = false;
      void finishListening(session, true);
    }
    if (activePlayback?.owner === owner) void activePlayback.cancel().catch(() => undefined);
    if (clear) committed.current = '';
    const available = availability();
    update({ status: 'idle', speaking: false, spokenCharIndex: null, transcript: committed.current, error: available.reason, supported: available.supported });
  }, [owner, update]);

  const reset = useCallback(() => cancel(true), [cancel]);

  useEffect(() => {
    mounted.current = true;
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') backgrounded.current = false;
      if (next === 'background' || (next === 'inactive' && (sessionRef.current || activePlayback?.owner === owner))) {
        backgrounded.current = true;
        cancel(false);
      }
    });
    const visibility = () => {
      if (typeof document === 'undefined') return;
      backgrounded.current = document.hidden;
      if (document.hidden) cancel(false);
    };
    const pageHide = () => { backgrounded.current = true; cancel(false); };
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', visibility);
      globalThis.addEventListener?.('pagehide', pageHide);
    }
    return () => {
      mounted.current = false;
      cancel(true);
      appState.remove();
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', visibility);
        globalThis.removeEventListener?.('pagehide', pageHide);
      }
    };
  }, [cancel, owner]);

  useEffect(() => { reset(); }, [contextKey, reset]);

  const start = useCallback(async () => {
    if (stateRef.current.status !== 'idle' || backgrounded.current || !mounted.current) return;
    const available = availability();
    update({ supported: available.supported, error: available.reason });
    if (!available.supported) return;
    const token = ++action.current;
    const currentEpoch = epoch.current;
    const current = () => mounted.current && !backgrounded.current && token === action.current && currentEpoch === epoch.current;
    update({ status: 'requesting', error: '' });
    const native = nativeRecognizer();
    try {
      if (native) {
        const permission = await native.requestPermissionsAsync();
        if (!current()) return;
        if (!permission.granted) {
          update({ status: 'idle', error: permission.restricted
            ? 'This device restricts speech recognition. Ask a grown-up for help, or read without the microphone.'
            : errorMessage('not-allowed') });
          return;
        }
      }
      await serialized(async () => {
        if (!current()) return;
        if (activeSession && !(await finishListening(activeSession, true))) {
          if (current()) update({ status: 'idle', error: 'The microphone is still closing. Please try Listen again shortly.' });
          return;
        }
        if (activePlayback) await activePlayback.cancel();
        if (!current()) return;
        const base = committed.current;
        const { session, begin } = makeSession(owner, native, {
          started: () => { if (currentEpoch === epoch.current) update({ status: 'listening' }); },
          transcript: (finalText, interimText) => {
            if (currentEpoch !== epoch.current || !mounted.current) return;
            committed.current = join(base, finalText);
            update({ transcript: join(base, finalText, interimText) });
          },
          error: (code) => {
            if (currentEpoch === epoch.current && code !== 'aborted') update({ error: errorMessage(code) });
          },
          ended: () => {
            if (sessionRef.current !== session) return;
            sessionRef.current = null;
            if (currentEpoch === epoch.current) update({ status: 'idle', transcript: committed.current });
          },
        });
        sessionRef.current = session;
        activeSession = session;
        try { begin(); } catch (error) { session.close(); throw error; }
      });
    } catch {
      if (current()) update({ status: 'idle', error: 'Listening could not start. Check microphone access and try again, or read without it.' });
    }
  }, [owner, update]);

  const stop = useCallback(async () => {
    action.current += 1; // Cancels a permission request that has not completed.
    const currentEpoch = epoch.current;
    try {
      return await serialized(async () => {
        const session = sessionRef.current;
        const closed = !session || await finishListening(session);
        if (activePlayback?.owner === owner) await activePlayback.cancel();
        const ready = closed && !activeSession && !activePlayback;
        if (currentEpoch === epoch.current) update({
          status: 'idle', speaking: false,
          ...(!ready ? { error: 'Audio is still stopping. Please try again in a moment.' } : {}),
        });
        return ready && currentEpoch === epoch.current;
      });
    } catch {
      if (currentEpoch === epoch.current) update({ status: 'idle', error: 'Audio is still stopping. Please try again in a moment.' });
      return false;
    }
  }, [owner, update]);

  const speak = useCallback(async (text: string, rate = 0.8, language = 'en-US') => {
    const words = text.trim();
    if (!words || !mounted.current || backgrounded.current) return;
    const token = ++action.current;
    const currentEpoch = epoch.current;
    const current = () => mounted.current && !backgrounded.current && token === action.current && currentEpoch === epoch.current;
    try { await serialized(async () => {
      if (!current()) return;
      // Finalize the reader's last words before requesting any speaker audio.
      if (activeSession && !(await finishListening(activeSession))) {
        if (current()) update({ status: 'idle', error: 'The microphone is still closing. Try word help again in a moment.' });
        return;
      }
      if (activePlayback) await activePlayback.cancel();
      if (!current()) return;
      update({ status: 'idle', speaking: true, spokenCharIndex: null, error: '' });
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        if (activePlayback === playback) activePlayback = null;
        if (currentEpoch === epoch.current) update({ speaking: false, spokenCharIndex: null });
      };
      const playback: Playback = {
        owner,
        cancel: async () => {
          if (finished) return;
          let stopped = false;
          try { stopped = await within(Speech.stop(), 1000); } catch { /* Check the engine below. */ }
          if (!stopped && !finished) {
            let playing = true;
            try { await within(Speech.isSpeakingAsync().then((value) => { playing = value; }), 300); } catch { /* Keep the lock if unknown. */ }
            if (playing && !finished) throw new Error('playback-still-active');
          }
          done();
        },
      };
      activePlayback = playback;
      try {
        Speech.speak(words, {
          language, rate: Math.max(0.5, Math.min(1.2, rate)),
          onBoundary: (event: {charIndex:number}) => {
            if(current()&&Number.isFinite(event.charIndex)) update({spokenCharIndex:event.charIndex});
          },
          onDone: done, onStopped: done,
          onError: () => {
            done();
            if (current()) update({ error: 'Word help could not play. Check your sound settings and try again.' });
          },
        });
      } catch {
        done();
        if (current()) update({ error: 'Word help is unavailable on this device. You can keep reading.' });
      }
    }); } catch {
      if (current()) update({ status: 'idle', speaking: false, error: 'Audio is still stopping. Please try word help again in a moment.' });
    }
  }, [owner, update]);

  return { ...state, start, stop, reset, speak };
}
