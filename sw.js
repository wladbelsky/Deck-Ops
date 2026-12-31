'use strict';
/* The game without a network (js/app.js registers this). The page itself is asked of the network first, so a new version is
   there the next time it is opened, and read from what is kept when there is none. Whatever carries a version (`?v=N`)
   never changes: it is read from what is kept. The rest is asked first, too.
   **What is kept is always one whole game**: a new page is kept only when all the files it names are, and only then do the
   older ones go (`settle`). An update that is broken off leaves the game as it was.
   No list to keep: the scripts are read out of the page, the 3D models out of js/deck3d.js and
   js/ship-now.js (another ship's, and what is seen in port alone, are kept as they are read). */
const KEPT = 'deck-ops',
  /* s until the network is given up for a page that is kept */
  WAIT = 4;
const page = () => new URL('./', self.registration.scope).href,
  full = path => new URL(path, page()).href,
  /* the files a page names */
  named = html => [...html.matchAll(/(?:src|href)="([^":]+)"/g)].map(m => full(m[1]));

const good = r => r && r.ok && r.type === 'basic';
const put = async (url, answer) => (await caches.open(KEPT)).put(url, answer);
/* a file out of what is kept, else read and kept (once, however many ask for it at the same time) */
const coming = new Map();
async function get(url) {
  const kept = await caches.match(url);
  if (kept) return kept;
  if (!coming.has(url))
    coming.set(
      url,
      fetch(url)
        .then(async r => {
          if (good(r)) await put(url, r.clone());
          return r;
        })
        .finally(() => coming.delete(url))
    );
  return (await coming.get(url)).clone();
}
/* one after another; are they all there? */
async function fetchAll(list) {
  let all = true;
  for (const url of list) all = good(await get(url).catch(() => null)) && all;
  return all;
}
/* of several versions of a file: the one the page names, else the last */
async function tidy(list) {
  const cache = await caches.open(KEPT),
    keys = await cache.keys(),
    path = url => new URL(url).pathname,
    no = url => Number(new URL(url).searchParams.get('v')) || 0,
    best = new Map();
  for (const { url } of keys) if (!best.has(path(url)) || no(url) > no(best.get(path(url)))) best.set(path(url), url);
  for (const url of list) best.set(path(url), url);
  for (const q of keys) if (best.get(path(q.url)) !== q.url) await cache.delete(q);
}
/* a page has come: it is kept once all it wants is there, and what the one before it wanted goes */
async function settle(r) {
  const list = named(await r.clone().text());
  if (!(await fetchAll(list))) return;
  await put(page(), r);
  await tidy(list);
}

async function core() {
  const r = await fetch(page(), { cache: 'no-cache' });
  if (good(r)) await settle(r);
}
/* only for the game that has been installed: the 3D deck (some 16 MB), and the sounds and the music the page asks for */
async function rest(more) {
  const kept = await caches.match(page());
  if (!kept) return;
  const list = named(await kept.text());
  for (const url of list.filter(u => /\/js\/(deck3d|ship-now)\.js/.test(u))) {
    const text = await (await get(url)).text();
    await fetchAll([...text.matchAll(/'(assets\/models\/(?!\w+_near)[^']+)'/g)].map(m => full(m[1])));
  }
  await fetchAll((more || []).map(full));
  await tidy(list);
}

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(core());
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('message', e => {
  if (e.data && e.data.all) e.waitUntil(core().then(() => rest(e.data.all)));
});

const late = () => new Promise((_, no) => setTimeout(no, WAIT * 1000));
/* the network's, else (none, too slow, out of order) the one that is kept; `keep`: what is done with one that comes */
function first(e, url, keep) {
  const ask = fetch(url, { cache: 'no-cache' }),
    work = ask.then(r => (good(r) ? keep(r.clone()) : null)).catch(() => {});
  e.waitUntil(work);
  e.respondWith(
    caches.match(url).then(async kept => {
      if (!kept) return ask;
      const r = await Promise.race([ask, late()]).catch(() => null);
      return good(r) ? r : kept;
    })
  );
}
self.addEventListener('fetch', e => {
  const q = e.request,
    url = new URL(q.url);
  if (q.method !== 'GET' || url.origin !== location.origin || !q.url.startsWith(page()) || q.headers.has('range'))
    return;
  if (q.mode === 'navigate') {
    /* (?seed=5 is the same page; the showroom is another, and needs the network) */
    if (/\/(index\.html)?$/.test(url.pathname)) first(e, page(), settle);
    return;
  }
  if (!/[?&]v=\d/.test(url.search)) return first(e, q.url, r => put(q.url, r));
  e.respondWith(get(q.url));
});
