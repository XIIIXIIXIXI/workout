// Service worker: makes the app load without a connection (the gym basement).
//
// The app always starts from the copy stored on the phone, so it opens at once, also with a weak signal.
// Every time it opens, the files are fetched again in the background. A new version is stored
// as a complete set next to the one in use, and the app switches to it the next time it opens.
// Old and new files are therefore never mixed, also when the download stops halfway.
//
// A new file of the app must be added to FILES, or it will not work offline.

const FILES = [
  './',
  'css/app.css',
  'js/app.js',
  'js/logic.js',
  'js/store.js',
  'js/sync.js',
  'js/google.js',
  'js/cloud.js',
  'js/firebase-config.js',
  'vendor/firebase/firebase-app.js',
  'vendor/firebase/firebase-auth.js',
  'vendor/firebase/firebase-firestore-lite.js',
  'data/exercises.json',
  'assets/fonts/inter-latin.woff2',
  'assets/muscle-figure/male-front.svg',
  'assets/muscle-figure/male-back.svg',
  'assets/muscle-figure/female-front.svg',
  'assets/muscle-figure/female-back.svg',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
const PREFIX = 'workout-files-';   // one cache per downloaded version
const META = 'workout-meta';       // which version is in use, and which one is waiting

async function readState() {
  const hit = await (await caches.open(META)).match('state');
  return hit ? hit.json() : { current: null, pending: null };
}
async function writeState(state) {
  await (await caches.open(META)).put('state', new Response(JSON.stringify(state)));
}
const sameBytes = (a, b) => {
  const x = new Uint8Array(a), y = new Uint8Array(b);
  return x.length === y.length && x.every((v, i) => v === y[i]);
};

// Delete the stored sets that are no longer used
async function tidy(keep) {
  for (const key of await caches.keys()) if (key.startsWith(PREFIX) && !keep.includes(key)) await caches.delete(key);
}

// Download every file. Store them only if something changed, and only as a complete set.
async function refresh() {
  const fresh = await Promise.all(FILES.map(async (file) => {
    const res = await fetch(file, { cache: 'no-cache' });
    if (!res.ok) throw new Error(file + ' ' + res.status);
    return [file, res, await res.clone().arrayBuffer()];
  }));
  const state = await readState(), newest = state.pending || state.current;
  if (newest) {
    const stored = await caches.open(newest);
    let changed = false;
    for (const [file, , bytes] of fresh) {
      const hit = await stored.match(file);
      if (!hit || !sameBytes(await hit.arrayBuffer(), bytes)) { changed = true; break; }
    }
    if (!changed) return;
  }
  const name = PREFIX + Date.now(), cache = await caches.open(name);
  await Promise.all(fresh.map(([file, res]) => cache.put(file, res)));
  await writeState(state.current ? { current: state.current, pending: name } : { current: name, pending: null });
  await tidy([name, state.current]);
  if (state.current) (await self.clients.matchAll({ includeUncontrolled: true })).forEach((client) => client.postMessage('updated'));
}

async function respond(req) {
  let state = await readState();
  // Opening the app is the moment to switch to a version that was downloaded last time
  if (req.mode === 'navigate' && state.pending) {
    state = { current: state.pending, pending: null };
    await writeState(state);
    await tidy([state.current]);
  }
  if (state.current) {
    const cache = await caches.open(state.current);
    const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await cache.match('./') : null);
    if (hit) return hit;
  }
  return fetch(req);
}

self.addEventListener('install', (event) => event.waitUntil(refresh().then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const answer = respond(req);
  event.respondWith(answer);
  if (req.mode === 'navigate') event.waitUntil(answer.then(() => refresh()).catch(() => {}));
});
