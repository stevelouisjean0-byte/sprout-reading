import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { hasFiles, readSavedBooks, sizeLabel, unusedFiles, type SavedBook } from '../src/offline-books.ts';

const source = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const book = (id: string, urls = ['/assets/' + id + '.mp3']): SavedBook => ({ id, bytes: 1_600_000, urls, savedAt: '2026-12-23T12:00:00.000Z' });

test('a damaged list never claims a story is ready', () => {
  const known = new Set(['a', 'b']);
  assert.deepEqual(readSavedBooks([book('a'), book('b')], known).map(b => b.id), ['a', 'b']);
  for (const value of [undefined, null, 'a', {}, [null], [book('gone')], [{ ...book('a'), urls: [] }], [{ ...book('a'), urls: [4] }], [{ ...book('a'), bytes: -1 }], [{ ...book('a'), bytes: NaN }]]) {
    assert.deepEqual(readSavedBooks(value, known), []);
  }
  assert.equal(readSavedBooks([book('a'), book('a')], known).length, 1);
});

test('removing a story keeps files that another downloaded story still needs', () => {
  const a = book('a', ['/a.jpg', '/a.mp3', '/questions-1.mp3']), b = book('b', ['/b.jpg', '/b.mp3', '/questions-1.mp3']);
  assert.deepEqual(unusedFiles(a, [a, b]), ['/a.jpg', '/a.mp3']);
  assert.deepEqual(unusedFiles(b, []), b.urls);
  assert.deepEqual([sizeLabel(0), sizeLabel(1_649_000), sizeLabel(12_000_000)], ['under 0.1 MB', '1.6 MB', '12.0 MB']);
  assert.deepEqual([hasFiles({ id: 'the-red-kite' }), hasFiles({ id: 'custom-m1x2' })], [true, false]);
});

/** Run the helper script the way a browser does, with a network we control. */
function helper(saved: Record<string, Record<string, string>>, network: (url: string) => string | Error) {
  const handlers: Record<string, (event: unknown) => void> = {};
  const requests: string[] = [];
  const context = vm.createContext({ URL, Promise, Error, setTimeout: (fn: () => void) => setTimeout(fn, 25),
    self: { addEventListener: (name: string, fn: (event: unknown) => void) => { handlers[name] = fn; }, location: { origin: 'https://sprout.test' }, skipWaiting() {}, clients: { claim() {} } },
    caches: { match: async (key: string | { url: string }, { cacheName }: { cacheName: string }) => saved[cacheName]?.[typeof key === 'string' ? key : new URL(key.url).pathname] },
    fetch: async (request: { url: string }) => { requests.push(new URL(request.url).pathname); const answer = network(request.url); if (answer instanceof Error) throw answer; if (answer === 'slow') return new Promise(() => {}); return answer; } });
  vm.runInContext(source('public/sw.js'), context);
  return {
    requests,
    ask(path: string, extra: Record<string, unknown> = {}) {
      let answer: Promise<unknown> | undefined;
      const url = path.startsWith('http') ? path : 'https://sprout.test' + path;
      handlers.fetch({ request: { url, method: 'GET', mode: 'cors', headers: new Headers(), ...extra }, respondWith: (value: Promise<unknown>) => { answer = value; } });
      return answer;
    },
  };
}
const saved = { 'sprout-shell': { '/': 'saved page', '/offline/build': 'v1', '/_expo/static/js/web/app.js': 'saved app' }, 'sprout-books': { '/assets/kite.mp3': 'saved narration' } };

test('online, the newest page always comes from the network', async () => {
  const online = helper(saved, () => 'new page');
  assert.equal(await online.ask('/', { mode: 'navigate' }), 'new page');
  assert.equal(await online.ask('/manifest.webmanifest'), 'new page');
  assert.equal(await online.ask('/assets/kite.mp3'), 'saved narration');
  assert.equal(await online.ask('/assets/other.mp3'), 'new page');
});

test('offline or stuck, only a complete saved copy opens', async () => {
  const offline = helper(saved, () => new Error('offline'));
  assert.equal(await offline.ask('/', { mode: 'navigate' }), 'saved page');
  assert.equal(await offline.ask('/_expo/static/js/web/app.js'), 'saved app');
  await assert.rejects(offline.ask('/assets/other.mp3')!);
  assert.equal(await helper(saved, () => 'slow').ask('/', { mode: 'navigate' }), 'saved page');
  const partial = { ...saved, 'sprout-shell': { '/': 'saved page' } };
  await assert.rejects(helper(partial as never, () => new Error('offline')).ask('/', { mode: 'navigate' })!);
});

test('the helper leaves every other request alone', () => {
  const quiet = helper(saved, () => 'x');
  assert.equal(quiet.ask('https://elsewhere.test/assets/kite.mp3'), undefined);
  assert.equal(quiet.ask('/assets/kite.mp3', { method: 'POST' }), undefined);
  assert.equal(quiet.ask('/assets/kite.mp3', { headers: new Headers({ range: 'bytes=0-' }) }), undefined);
  assert.equal(quiet.ask('/phone.html', { mode: 'navigate' }), undefined);
  assert.equal(quiet.ask('/Sprout-Reading-at-home.pdf'), undefined);
  assert.deepEqual(quiet.requests, []);
  // Opening a cache by name would create it again after a family removed their downloads.
  assert.doesNotMatch(source('public/sw.js'), /caches\.open/);
});

test('the helper is installed only by a download, and phones never use it', () => {
  const store = source('src/offline-store.web.ts');
  assert.equal(store.match(/serviceWorker\.register/g)?.length, 1);
  assert.ok(store.indexOf('serviceWorker.register') > store.indexOf('export async function saveBook'));
  assert.doesNotMatch(source('public/index.html') + source('App.tsx'), /serviceWorker/);
  assert.doesNotMatch(source('src/offline-store.ts'), /caches|serviceWorker|fetch\(/);
  // An older copy is cleared before anything else, and the mark that allows opening is written last.
  const keep = store.slice(store.indexOf('export async function keepAppCurrent'));
  assert.ok(keep.indexOf('caches.delete(SHELL)') < keep.indexOf('fetch('));
  assert.ok(keep.lastIndexOf('shell.put(') === keep.indexOf('shell.put(BUILD'));
});

test('every picture on the app’s own screens is kept for reading without internet', () => {
  // Story covers are saved with their story. Everything else must be in the list the browser keeps.
  const pictures = (text: string) => [...text.matchAll(/illustrations\/([\w.-]+)/g)].map(match => match[1]);
  const kept = new Set(pictures(source('src/offline-store.web.ts')));
  const screens = readdirSync(new URL('../src/', import.meta.url)).filter(file => /\.tsx?$/.test(file) && !['story-covers.ts', 'offline-store.web.ts'].includes(file));
  const used = new Set([source('App.tsx'), ...screens.map(file => source('src/' + file))].flatMap(pictures));
  assert.ok(used.size >= 8, 'the pictures were found');
  assert.deepEqual([...used].filter(name => !kept.has(name)), []);
});
