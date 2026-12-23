/*
 * Opens Sprout and its downloaded stories when there is no internet.
 *
 * It is installed only after a family downloads a story, and removed with the last one.
 * While there is a connection the network always comes first, so nobody is held on an
 * old version. The page itself saves and clears files. This script only hands them out.
 *
 * To switch it off everywhere, publish this file with only these two lines:
 *   self.addEventListener('install', () => self.skipWaiting());
 *   self.addEventListener('activate', () => self.registration.unregister());
 */
const SHELL = 'sprout-shell', BOOKS = 'sprout-books', BUILD = '/offline/build';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

// Looks without creating anything, so a removed download stays removed.
const saved = (request, cacheName) => caches.match(request, { cacheName, ignoreVary: true });

async function openApp(request) {
  const late = new Promise((_, reject) => setTimeout(() => reject(new Error('slow')), 6000));
  try {
    return await Promise.race([fetch(request), late]);
  } catch (error) {
    // A saved copy without its build mark is incomplete. Let the browser say it is offline.
    const page = await saved(BUILD, SHELL) && await saved('/', SHELL);
    return page || fetch(request);
  }
}
async function openFile(request) {
  return await saved(request, BOOKS) || await saved(request, SHELL) || fetch(request);
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('range')) return;
  if (request.mode === 'navigate') { if (url.pathname === '/') event.respondWith(openApp(request)); return; }
  // These names change whenever their contents change, so a saved copy is never out of date.
  if (/^\/(assets|_expo\/static)\//.test(url.pathname)) event.respondWith(openFile(request));
  else if (/^\/(manifest\.webmanifest|favicon\.ico|icons\/)/.test(url.pathname)) event.respondWith(fetch(request).catch(() => openFile(request)));
});
