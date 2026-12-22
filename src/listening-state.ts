import { alignReading, normalize, tokenize } from './reading-engine.ts';

// Browser recognition may send audio off the device. Keep it off pending review.
export const WEB_LISTENING_ENABLED = false;
export const listeningAllowed = (platform: string) => platform !== 'web' || WEB_LISTENING_ENABLED;

export const listeningMessage = {
  off: '',
  following: "I'm following along.",
  unsure: "I'm not sure I heard that. That's on me, not you.",
  stopped: 'Listening stopped. You can keep reading.',
} as const;
export type ListeningState = keyof typeof listeningMessage;
export const STALL_MS = 5_000;
export const SILENCE_MS = 12_000;

type Snapshot = { status: 'off' | 'stopped' } | {
  status: 'active' | 'ended';
  heardWords: number;
  matches: number;
  complete: boolean;
  quietMs: number;
  stalledMs: number;
  final: boolean;
};

/** The only decision made from recognition is which prompt to show. */
export function listeningState(s: Snapshot): ListeningState {
  if (!('heardWords' in s)) return s.status;
  if (s.quietMs >= SILENCE_MS) return 'stopped';
  // A device can finish a phrase and close in the same tick. Keep the
  // choices available after a final mismatch, even with the mic closed.
  const uncertain = s.heardWords > 0 && !s.complete && (
    s.stalledMs >= STALL_MS || ((s.final || s.heardWords >= 3) && s.matches * 3 < s.heardWords)
  );
  if (s.status === 'ended') return uncertain && s.final ? 'unsure' : 'stopped';
  if (uncertain) return 'unsure';
  // Give the recognizer time to revise a short partial word.
  return s.matches ? 'following' : 'off';
}

/** Store only positions in the book and counters for this attempt. The speech
 * string lives only inside the synchronous result handler. */
export function listeningAttempt(passage: string, now: number) {
  const words = tokenize(passage);
  const count = words.filter(word => normalize(word)).length;
  let confirmed: number[] = [];
  let indices: number[] = [];
  let heardWords = 0;
  let final = false;
  let lastSpeech = now;
  let lastProgress = now;
  let furthest = 0;

  function receive(speech: string, isFinal: boolean, time: number) {
    const full = alignReading(passage, speech);
    if (!full.heardWords) return;
    if (!heardWords) lastProgress = time;
    // Native engines may give another phrase or repeat the entire passage.
    // A cumulative revision must not highlight a repeated word a second time.
    const offset = (confirmed.at(-1) ?? -1) + 1;
    const cumulative = confirmed.every((index, i) => full.matchedIndices[i] === index);
    if (cumulative) {
      indices = full.matchedIndices;
      heardWords = full.heardWords;
    } else {
      const rest = alignReading(words.slice(offset).join(' '), speech);
      indices = confirmed.concat(rest.matchedIndices.map(i => i + offset));
      heardWords = confirmed.length + rest.heardWords;
    }
    if (isFinal) confirmed = indices;
    final = isFinal;
    lastSpeech = time;
    if (indices.length > furthest) {
      lastProgress = time;
      furthest = indices.length;
    }
  }

  function snapshot(time: number, status: 'active' | 'ended' = 'active') {
    const state = listeningState({
      status, heardWords, matches: indices.length, complete: count > 0 && indices.length === count,
      quietMs: time - lastSpeech, stalledMs: time - lastProgress, final,
    });
    const silence = lastSpeech + SILENCE_MS;
    const next = heardWords && state !== 'unsure' && indices.length < count
      ? Math.min(lastProgress + STALL_MS, silence) : silence;
    return { state, indices, next };
  }
  return { receive, snapshot };
}

/** Choose a book word for optional playback. Never mark the target in the text. */
export function helpWord(passage: string, indices: number[]) {
  const words = tokenize(passage);
  const start = (indices.at(-1) ?? -1) + 1;
  return words.slice(start).find(word => normalize(word)) ?? words.find(word => normalize(word));
}
