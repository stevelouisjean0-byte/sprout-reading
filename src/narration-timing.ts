import type { NarrationParagraph } from './story-audio';

export function narrationOffsets(text: string) {
  return Array.from(text.matchAll(/\S+/gu), token => token.index);
}

export function wordAtTime(page: NarrationParagraph, seconds: number): number {
  // Keep the last word highlighted through a natural pause between words.
  let low = 0, high = page.words.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (page.words[mid].start <= seconds) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

export function narrationStop(pages: NarrationParagraph[], index: number) {
  const page = pages[index], next = pages[index + 1];
  // Allow the last consonant to finish, without playing the next paragraph.
  return next ? Math.max(page.end, Math.min(page.end + .2, next.start - .06)) : page.end + .2;
}
