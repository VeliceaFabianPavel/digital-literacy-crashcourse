/* Keeps a copy of the whole course, so that it opens without a connection. The build puts VERSION and FILES in front of this code. */
declare const self: ServiceWorkerGlobalScope;
declare const VERSION: string;
declare const FILES: string[];

const CACHE = `lumen-${VERSION}`;
const START = new URL('./', self.registration.scope).href;

self.addEventListener('install', (event) => {
  const requests = FILES.map((file) => new Request(new URL(file, self.registration.scope), { cache: 'no-cache' }));
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(requests)));
});

/** A new version waits until every window of the course is closed. So the page and its parts always belong together. */
self.addEventListener('activate', (event) => {
  const old = async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('lumen-') && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  };
  event.waitUntil(old());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  const answer = async (): Promise<Response> => {
    const cache = await caches.open(CACHE);
    const exact = await cache.match(url.origin + url.pathname);
    if (exact) return exact;
    // Every address of the course is the same page. A file has an ending.
    const isPage = request.mode === 'navigate' && !/\.\w+$/.test(url.pathname);
    return (isPage && (await cache.match(START))) || fetch(request);
  };
  event.respondWith(answer());
});

export {};
