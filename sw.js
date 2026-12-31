/* Offline cache. Change V whenever any file changes so phones pick up the new version. */
/* 'tonnage' is the app's first name. It stays in storage names so saved data carries over. */
const V = 'tonnage-12';
/* The label reader's big files (about 13 MB) are fetched on the first scan and kept across updates. Raise the number if they change. */
const BIG = 'labelreader-1', isBig = u => /\/ocr\/(ort\.|.*\.onnx$)/.test(u);
const FILES = ['./', 'index.html', 'style.css', 'manifest.json', 'js/exercises.js', 'js/more.js', 'js/foods.js', 'js/label.js', 'ocr/worker.js', 'js/core.js', 'js/program.js', 'js/coach.js', 'js/guide.js', 'js/store.js', 'js/app.js', 'fonts/sora.woff2', 'img/barbell.jpg', 'img/rack.jpg', 'img/dumbbells.jpg', 'img/kettle.jpg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-180.png'];
addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())); });
addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('tonnage-') && n !== V) || (n.startsWith('labelreader-') && n !== BIG)).map(n => caches.delete(n)))).then(() => clients.claim())); });
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (isBig(e.request.url)) return e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const c = n.clone(); e.waitUntil(caches.open(BIG).then(b => b.put(e.request, c)).catch(() => {})); } return n; })));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(c => c.length ? c[0].focus() : clients.openWindow('./'))); });
