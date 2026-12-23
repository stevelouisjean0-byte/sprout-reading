import { STORY_NARRATION } from './story-audio';
import { findRange, type Clip } from './audio-plan';
import { tracks } from './practice-audio';
import offsets from './practice-timings.json';
import { soundKey } from './letter-sounds';

export const welcomeLine = 'Welcome to Sprout Reading! A world in every story.';

const compact = (s: string) => s.trim().replace(/\s+/gu, ' ');
const plain = (s: string) => compact(s).toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const index = new Map<string, Clip>();
const words = new Map<string, Clip>();
for (const [key, track, start, end] of offsets as [string, number, number, number][]) {
  const clip = { source: tracks[track], start: start / 1000, end: end / 1000 };
  index.set(key, clip);
  // Letter names in ABCs are different from the word "a".
  if (!/\s/u.test(key) && !/^[A-Z]$/.test(key)) words.set(plain(key), clip);
}

export function recordedWord(word: string, storyId?: string): Clip | undefined {
  const key = plain(word);
  if (!key) return;
  const single = words.get(key) ?? (word.length > 1 ? index.get(compact(word)) : undefined);
  const asset = storyId && STORY_NARRATION[storyId];
  if (single && !asset) return single;
  const inStory = asset ? findRange(asset, word) : undefined;
  // A downloaded story can still say its own words without internet.
  return single ? { ...single, ...(inStory ? { fallback: { ...inStory, cues: undefined } } : {}) } : inStory;
}

/** The sound a letter tile makes. */
export const recordedSound = (tile: string): Clip | undefined => index.get(soundKey(tile));

export function recordedPrompt(text: string | string[]): Clip[] {
  const clips: Clip[] = [];
  for (const part of typeof text === 'string' ? [text] : text) {
    const key = compact(part);
    const clip = index.get(key) ?? words.get(plain(key));
    // Never silently skip a missing answer or speak only part of a question.
    if (!clip) return [];
    clips.push(clip);
  }
  return clips;
}

/** A saved word and the sentence it came from. A family story has neither, and gets an empty list. */
export function wordClips(word: string, storyId: string, sentence?: string): Clip[] {
  const asset = STORY_NARRATION[storyId], said = recordedWord(word, storyId);
  const line = asset && sentence ? findRange(asset, sentence) : undefined;
  return [said, line].filter(clip => clip !== undefined);
}
