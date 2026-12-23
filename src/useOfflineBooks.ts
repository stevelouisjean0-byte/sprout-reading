import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { booksIncluded, canDownload, keepAppCurrent, removeAllBooks, removeBook, saveBook, savedBooks } from './offline-store';
import type { SavedBook } from './offline-books';
import type { Story } from './types';

export type BookState = 'download' | 'saving' | 'saved';
export type OfflineBooks = {
  /** Phones and tablets already hold every story, so there is nothing to download. */
  included: boolean;
  available: boolean;
  online: boolean;
  books: SavedBook[];
  problem: string;
  state: (id: string) => BookState;
  save: (story: Story) => void;
  remove: (id: string) => void;
  removeAll: () => Promise<void>;
};

export function useOfflineBooks(stories: Story[]): OfflineBooks {
  const [books, setBooks] = useState<SavedBook[]>([]);
  const [saving, setSaving] = useState<string[]>([]);
  const [problem, setProblem] = useState('');
  const [online, setOnline] = useState(() => Platform.OS !== 'web' || typeof navigator === 'undefined' || navigator.onLine !== false);
  const [available] = useState(canDownload);
  // One change at a time, so two quick taps cannot overwrite each other's list.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const run = useCallback((work: () => Promise<SavedBook[]>, sorry: string) => {
    queue.current = queue.current.then(async () => {
      try { setBooks(await work()); setProblem(''); } catch { setProblem(sorry); }
    });
    return queue.current;
  }, []);

  useEffect(() => {
    if (!available) return;
    void run(() => savedBooks(stories), '');
    // Refresh the copy that opens without internet once this version is running.
    queue.current = queue.current.then(() => keepAppCurrent()).catch(() => undefined);
    const change = () => {
      setOnline(navigator.onLine !== false);
      if (navigator.onLine) void run(() => savedBooks(stories), '');
    };
    globalThis.addEventListener('online', change);
    globalThis.addEventListener('offline', change);
    return () => { globalThis.removeEventListener('online', change); globalThis.removeEventListener('offline', change); };
  }, []);

  return {
    included: booksIncluded, available, online, books, problem,
    state: id => saving.includes(id) ? 'saving' : books.some(book => book.id === id) ? 'saved' : 'download',
    save: story => {
      if (saving.includes(story.id)) return;
      setSaving(list => [...list, story.id]);
      void run(() => saveBook(story), navigator.onLine === false ? 'Connect to the internet to download a story.' : 'That story did not download. Check your connection, or remove a download to make space.')
        .then(() => setSaving(list => list.filter(id => id !== story.id)));
    },
    remove: id => void run(() => removeBook(id), 'That download could not be removed. Please try again.'),
    removeAll: async () => { await run(async () => { await removeAllBooks(); return []; }, 'The downloads could not be removed. Please try again.'); },
  };
}
