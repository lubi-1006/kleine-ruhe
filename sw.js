/* Hält die Oberfläche auf dem Handy bereit, damit sie auch ohne Internet aufgeht. Eure Einträge liegen nicht hier. */
var CACHE = 'kleine-ruhe-1';
var FILES = ['./', 'apple-touch-icon.png', 'icon-64.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/** Neueste Fassung aus dem Netz; ohne oder bei sehr langsamem Internet die gespeicherte. */
function page() {
  return caches.open(CACHE).then(function (cache) {
    return cache.match('./').then(function (saved) {
      var fresh = fetch('./', { cache: 'no-cache' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return cache.put('./', r.clone()).then(function () { return r; });
      });
      if (!saved) return fresh;
      return Promise.race([fresh, new Promise(function (ok) { setTimeout(function () { ok(saved); }, 2500); })])
        .catch(function () { return saved; });
    });
  });
}

self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (e.request.mode === 'navigate') { e.respondWith(page()); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || fetch(e.request); }));
});
