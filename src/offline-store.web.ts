import { readSavedBooks, unusedFiles, type SavedBook } from './offline-books';
import { recordedPrompt } from './spoken-library';
import { STORY_NARRATION } from './story-audio';
import { illustrations } from './story-covers';
import { spokenQuestion } from './story-questions';
import type { Story } from './types';

const SHELL = 'sprout-shell', BOOKS = 'sprout-books', LIST = '/offline/books', BUILD = '/offline/build';

export const booksIncluded = false;
export function canDownload(): boolean {
  try { return typeof caches !== 'undefined' && 'serviceWorker' in navigator && globalThis.isSecureContext; } catch { return false; }
}

const address = (source: unknown): string | undefined => {
  const uri = typeof source === 'string' ? source : (source as { uri?: string; default?: string })?.uri ?? (source as { default?: string })?.default;
  return uri ? new URL(uri, location.origin).pathname : undefined;
};
/** The cover, the narration and the recorded questions. Words in the story play from its narration. */
function filesFor(story: Story): string[] {
  const questions = story.questions.flatMap(question => recordedPrompt(spokenQuestion(question))).map(clip => clip.source);
  return [...new Set([illustrations[story.id], STORY_NARRATION[story.id]?.audio, ...questions].map(address).filter((url): url is string => !!url))];
}

async function readList(cache: Cache): Promise<unknown> {
  try { return await (await cache.match(LIST))?.json(); } catch { return undefined; }
}
const writeList = (cache: Cache, books: SavedBook[]) => cache.put(LIST, new Response(JSON.stringify(books), { headers: { 'content-type': 'application/json' } }));

async function store(cache: Cache, url: string): Promise<number> {
  const held = await cache.match(url);
  if (held) return (await held.blob()).size;
  const response = await fetch(url, { credentials: 'same-origin' });
  // A missing file comes back as the home page with an OK status on this kind of host.
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error('missing ' + url);
  const copy = response.clone();
  const { size } = await response.blob();
  await cache.put(url, copy);
  return size;
}

/** Downloads whose files are all still here. A story that changed in an update is fetched again when there is a connection. */
export async function savedBooks(stories: Story[]): Promise<SavedBook[]> {
  if (!canDownload() || !(await caches.has(BOOKS))) return [];
  const cache = await caches.open(BOOKS);
  const listed = readSavedBooks(await readList(cache), new Set(stories.map(story => story.id)));
  const ready: SavedBook[] = [];
  for (const book of listed) {
    const urls = filesFor(stories.find(story => story.id === book.id)!);
    const missing = (await Promise.all(urls.map(async url => await cache.match(url) ? '' : url))).filter(Boolean);
    try {
      for (const url of missing) await store(cache, url);
      ready.push(missing.length ? { ...book, urls } : book);
    } catch { /* Offline after an update. The badge returns to Download until there is a connection. */ }
  }
  return ready;
}

export async function saveBook(story: Story): Promise<SavedBook[]> {
  const cache = await caches.open(BOOKS);
  const urls = filesFor(story);
  const before = readSavedBooks(await readList(cache), new Set([story.id, ...listedIds(await readList(cache))]));
  try {
    let bytes = 0;
    for (const url of urls) bytes += await store(cache, url);
    const books = [...before.filter(book => book.id !== story.id), { id: story.id, bytes, urls, savedAt: new Date().toISOString() }];
    await writeList(cache, books);
    await navigator.serviceWorker.register('/sw.js');
    await keepAppCurrent();
    return books;
  } catch (error) {
    // Leave nothing half downloaded.
    if (!before.some(book => book.id === story.id)) for (const url of unusedFiles({ id: story.id, bytes: 0, urls, savedAt: '' }, before)) await cache.delete(url);
    if (!before.length) await removeAllBooks();
    throw error;
  }
}
const listedIds = (value: unknown) => Array.isArray(value) ? value.map(book => String(book?.id)) : [];

export async function removeBook(id: string): Promise<SavedBook[]> {
  const cache = await caches.open(BOOKS);
  const list = await readList(cache);
  const books = readSavedBooks(list, new Set(listedIds(list)));
  const removed = books.find(book => book.id === id);
  const remaining = books.filter(book => book !== removed);
  if (!remaining.length) { await removeAllBooks(); return []; }
  await writeList(cache, remaining);
  if (removed) for (const url of unusedFiles(removed, remaining)) await cache.delete(url);
  return remaining;
}

/** Back to an ordinary web page: no saved files and no helper script. */
export async function removeAllBooks(): Promise<void> {
  if (!canDownload()) return;
  await Promise.all([caches.delete(BOOKS), caches.delete(SHELL)]);
  await (await navigator.serviceWorker.getRegistration('/'))?.unregister();
}

const art = [
  require('../assets/illustrations/trio-badge.jpg'), require('../assets/illustrations/trio-home-banner.jpg'), require('../assets/illustrations/sprout-buddy-v2.png'),
  require('../assets/illustrations/trio-welcome-hero.jpg'), require('../assets/illustrations/trio-welcome-wide.webp'),
  require('../assets/illustrations/coach-milo.jpg'), require('../assets/illustrations/coach-luna.jpg'), require('../assets/illustrations/coach-bibi.jpg'),
];

/**
 * Keep the copy of the app that opens without internet the same as the one running now.
 * An older copy is deleted first. It must never meet a save written by a newer version.
 */
export async function keepAppCurrent(): Promise<void> {
  if (!canDownload() || !(await caches.has(BOOKS))) return;
  const scripts = [...document.querySelectorAll<HTMLScriptElement>('script[src]')].map(script => new URL(script.src).pathname).filter(path => path.startsWith('/_expo/'));
  if (!scripts.length) return;
  const build = scripts.join(' ');
  const current = await (await caches.open(SHELL)).match(BUILD);
  if (current && await current.text() === build) return;
  await caches.delete(SHELL);
  const fonts = performance.getEntriesByType('resource').map(entry => new URL(entry.name, location.origin))
    .filter(url => url.origin === location.origin && /\.(ttf|woff2?)$/.test(url.pathname)).map(url => url.pathname);
  const shell = await caches.open(SHELL);
  const page = await fetch('/', { cache: 'no-cache' });
  const html = await page.clone().text();
  // The server may already have a newer build than the one on screen. Wait for the next visit.
  if (!page.ok || !scripts.every(path => html.includes(path))) return;
  await shell.put('/', page);
  for (const url of new Set([...scripts, ...fonts, ...art.map(address).filter((path): path is string => !!path), '/manifest.webmanifest', '/icons/sprout-192.png', '/favicon.ico'])) {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error('missing ' + url);
    await shell.put(url, response);
  }
  // The mark goes last, so a copy that was cut short is never opened.
  await shell.put(BUILD, new Response(build));
}
