'use strict';
/* The game without a network (js/app.js registers this). The page itself is asked of the network first, so a new version is
   there the next time it is opened, and read from what is kept when there is none. Whatever carries a version (`?v=N`)
   never changes: it is read from what is kept, and the older one of the same file goes. The rest is asked first, too.
   No list to keep: the scripts are read out of the page, the 3D models out of js/deck3d.js and
   js/ship-now.js (another ship's, and what is seen in port alone, are kept as they are read). */
const KEPT = 'deck-ops',
  /* s until the network is given up for a page that is kept */
  WAIT = 4;
const page = () => new URL('./', self.registration.scope).href;

const good = r => r && r.ok && r.type === 'basic';
async function keep(url, answer) {
  const cache = await caches.open(KEPT),
    path = new URL(url).pathname;
  await cache.put(url, answer);
  for (const old of await cache.keys())
    if (new URL(old.url).pathname === path && old.url !== url) await cache.delete(old);
}
/* read and keep those of the files that are not kept yet */
async function fetchAll(list) {
  for (const url of list) {
    if (await caches.match(url)) continue;
    const r = await fetch(url);
    if (good(r)) await keep(url, r);
  }
}
const full = path => new URL(path, page()).href;

async function core() {
  const r = await fetch(page(), { cache: 'no-cache' });
  if (!good(r)) return;
  const html = await r.clone().text();
  await fetchAll([...html.matchAll(/(?:src|href)="([^":]+)"/g)].map(m => full(m[1])));
  /* (last: a page is kept only with all it wants) */
  await keep(page(), r);
}
/* the 3D deck, some 16 MB: only for the game that has been installed */
async function models() {
  const kept = (await (await caches.open(KEPT)).keys()).filter(q => /\/js\/(deck3d|ship-now)\.js/.test(q.url));
  for (const q of kept) {
    const text = await (await caches.match(q)).text();
    await fetchAll([...text.matchAll(/'(assets\/models\/(?!\w+_near)[^']+)'/g)].map(m => full(m[1])));
  }
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(core());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  if (e.data === 'models') e.waitUntil(core().then(models));
});

const late = () => new Promise((_, no) => setTimeout(no, WAIT * 1000));
async function first(url) {
  const kept = await caches.match(url),
    ask = fetch(url, { cache: 'no-cache' }).then(async r => {
      if (good(r)) await keep(url, r.clone());
      return r;
    });
  if (!kept) return ask;
  try {
    return await Promise.race([ask, late()]);
  } catch (e) {
    ask.catch(() => {});
    return kept;
  }
}
self.addEventListener('fetch', e => {
  const q = e.request,
    url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== location.origin || !q.url.startsWith(page()) || q.headers.has('range'))
    return;
  if (q.mode === 'navigate') {
    /* (?seed=5 is the same page; the showroom is another, and needs the network) */
    if (/\/(index\.html)?$/.test(url.pathname)) e.respondWith(first(page()));
    return;
  }
  if (!/[?&]v=\d/.test(url.search)) return e.respondWith(first(q.url));
  e.respondWith(
    caches.match(q.url).then(
      kept =>
        kept ||
        fetch(q.url).then(async r => {
          if (good(r)) await keep(q.url, r.clone());
          return r;
        })
    )
  );
});
