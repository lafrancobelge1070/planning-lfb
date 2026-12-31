/* Garde l'application (pas les données) sur l'appareil pour qu'elle s'ouvre sans réseau */
const V = 'lfb-1', F = ['./', 'index.html', 'app.js', 'google.js', 'sync.js', 'config.js', 'manifest.webmanifest', 'icons/192.png'];
addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(F))); });
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('lfb-') && x !== V).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || caches.match('./')));
});
