/* Private to this Pages project. Cache only the listed, public app files. */
'use strict';
const ROOT = self.registration.scope;
const PREFIX = 'petejects/' + ROOT + '|';
const CACHE = PREFIX + 'e2d7b8ddc6f3fbc3';
const ASSETS = new Set([
  "favicon.ico",
  "index.html",
  "manifest.webmanifest",
  "pwa/icon-192.png",
  "pwa/icon-512.png"
].map(name => new URL(name, ROOT).href));
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(store =>
    store.addAll([...ASSETS].map(url => new Request(url, {cache: 'reload', credentials: 'omit'})))));
});
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key !== CACHE && (key.startsWith(PREFIX))) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(ROOT) || req.headers.has('range') || req.headers.has('authorization')) return;
  const key = new URL(req.url);
  key.search = key.hash = '';
  if (key.href === ROOT) key.pathname += 'index.html';
  if (!ASSETS.has(key.href)) return;
  // Canonical URLs only. No query strings, shared links, blobs, or API requests in storage.
  const result = (async () => {
    const store = await caches.open(CACHE);
    const hit = await store.match(key.href);
    if (hit && self.navigator.onLine === false) return hit;
    try {
      const fresh = await fetch(key.href, {cache:'default', credentials:'omit', redirect:'error'});
      if (fresh.status === 200) {
        try { await store.put(key.href, fresh.clone()); } catch (_) { /* storage may be full */ }
      } else if (hit && fresh.status >= 500) return hit;
      return fresh;
    } catch (err) {
      if (hit) return hit;
      throw err;
    }
  })();
  event.respondWith(result);
});
