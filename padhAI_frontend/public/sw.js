// Keeps a copy of the app on the device, so saved notes, flashcards, formula sheets and
// the question bank open without internet. Your study data is not touched here.
const CACHE = 'padhai-app';
// Hosts often send "Vary: Origin", which would make a saved file look like a different one
const ANY = { ignoreVary: true };
const FONTS = ['https://fonts.googleapis.com', 'https://fonts.gstatic.com'];

// offline-files.json is written by the build (see vite.config.js)
const saveApp = async () => {
  const cache = await caches.open(CACHE);
  const response = await fetch('/offline-files.json', { cache: 'no-store' });
  if (!response.ok) return;
  const files = await response.json();
  const kept = new Set((await cache.keys()).map((request) => new URL(request.url).pathname));
  await Promise.all(files.filter((file) => !kept.has(file)).map((file) => cache.add(file).catch(() => {})));
  // Drop files that belong to older versions
  await Promise.all((await cache.keys())
    .filter((request) => {
      const { origin, pathname } = new URL(request.url);
      return origin === self.location.origin && pathname.startsWith('/assets/') && !files.includes(pathname);
    })
    .map((request) => cache.delete(request)));
};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('message', (event) => {
  if (event.data === 'save-app') event.waitUntil(saveApp().catch(() => {}));
});

const fromNetwork = async (request, key = request) => {
  const response = await fetch(request);
  if (response.ok || response.type === 'opaque') {
    const cache = await caches.open(CACHE);
    await cache.put(key, response.clone());
  }
  return response;
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const mine = url.origin === self.location.origin;

  // Pages: always the newest version when there is a connection
  if (request.mode === 'navigate' && mine) {
    event.respondWith(fromNetwork(request, '/index.html').catch(async () => (await caches.match('/index.html', ANY)) || Response.error()));
    return;
  }
  // Built files have a new name whenever they change, so a saved copy is always right
  if ((mine && url.pathname.startsWith('/assets/')) || FONTS.includes(url.origin)) {
    event.respondWith(caches.match(request, ANY).then((saved) => saved || fromNetwork(request)));
    return;
  }
  if (mine && ['/favicon.png', '/manifest.webmanifest'].includes(url.pathname)) {
    event.respondWith(fetch(request).catch(async () => (await caches.match(request, ANY)) || Response.error()));
  }
});
