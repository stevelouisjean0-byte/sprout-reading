import type { Story } from './types';

/** One downloaded story. The files stay in the browser's own storage. */
export type SavedBook = { id: string; bytes: number; urls: string[]; savedAt: string };

export const sizeLabel = (bytes: number) => bytes < 100_000 ? 'under 0.1 MB' : (bytes / 1_000_000).toFixed(1) + ' MB';

/** Read the saved list. Anything damaged or unfamiliar is treated as not downloaded. */
export function readSavedBooks(value: unknown, known: ReadonlySet<string>): SavedBook[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.filter((book): book is SavedBook => {
    const fine = !!book && typeof book === 'object' && typeof book.id === 'string' && known.has(book.id) && !seen.has(book.id)
      && Number.isFinite(book.bytes) && book.bytes >= 0 && typeof book.savedAt === 'string'
      && Array.isArray(book.urls) && book.urls.length > 0 && book.urls.every((url: unknown) => typeof url === 'string');
    if (fine) seen.add(book.id);
    return fine;
  });
}

/** Files that no remaining story uses. Stories can share a question recording. */
export function unusedFiles(removed: SavedBook, remaining: readonly SavedBook[]) {
  const needed = new Set(remaining.filter(book => book.id !== removed.id).flatMap(book => book.urls));
  return removed.urls.filter(url => !needed.has(url));
}

/** Stories written by a family have no files to download. Their words are already on the device. */
export const hasFiles = (story: Pick<Story, 'id'>) => !story.id.startsWith('custom-');
