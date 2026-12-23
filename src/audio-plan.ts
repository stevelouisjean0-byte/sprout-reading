import { narrationOffsets, narrationStop } from './narration-timing.ts';
import type { NarrationParagraph, StoryNarrationAsset } from './story-audio';

export type Clip = {
  source: number | string;
  start: number;
  end: number;
  cues?: { time: number; char: number }[];
  /** The same word from another recording, for when the first cannot load. */
  fallback?: Clip;
};

export type SoundEvents = {
  position: (char: number) => void;
  end: () => void;
  fail: () => void;
};

export const speedFor = (rate: number) => Math.max(.78, Math.min(1.15, 1 + (rate - .82) * .6));

/** Use the ordinal of each displayed token. A repeated sentence or word must
 * start at its own occurrence, not at the first matching text on the page. */
export function storyRange(asset: StoryNarrationAsset, page: number, text: string,
  first = 0, tap = 0): Clip | undefined {
  const p: NarrationParagraph | undefined = asset.paragraphs[page];
  const tokens = narrationOffsets(text);
  if (!p || !tokens.length || first < 0 || first + tokens.length > p.words.length) return;
  const cues = tokens.map((t, i) => ({ time: p.words[first + i].start, char: t }));
  const start = cues.reduce((at, cue) => cue.char <= tap ? cue.time : at, cues[0].time);
  const after = first + tokens.length;
  const last = p.words[after - 1];
  const next = p.words[after]?.start ?? asset.paragraphs[page + 1]?.start ?? Infinity;
  const end = after === p.words.length ? narrationStop(asset.paragraphs, page) : Math.max(last.end, Math.min(last.end + .2, next - .06));
  return { source: asset.audio, start, end, cues };
}

/** Find the recorded passage behind a quiz clue, ignoring only punctuation. */
export function findRange(asset: StoryNarrationAsset, text: string, page?: number): Clip | undefined {
  const clean = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const target = text.trim().split(/\s+/u).map(clean);
  if (!target[0]) return;
  for (const p of asset.paragraphs) {
    if (page !== undefined && page !== p.paragraph) continue;
    const first = p.words.findIndex((_, i) =>
      target.every((word, k) => word === clean(p.words[i+k]?.word ?? '')));
    if (first >= 0) return storyRange(asset, p.paragraph, text, first);
  }
}

export function cursor(clip: Clip, time: number): number | undefined {
  if (!clip.cues || time < clip.start || time >= clip.end) return;
  let i = clip.cues.length - 1;
  while (i >= 0 && clip.cues[i].time > time) i--;
  return clip.cues[i]?.char;
}
