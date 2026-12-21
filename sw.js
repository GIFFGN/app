// Permite instalar la app, abrirla aunque falle la conexión y recibir notificaciones.
// Siempre intenta descargar la versión más nueva primero (red primero).
const CACHE = 'gif-app-v20.1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html')))
  );
});

// ---------- Notificaciones (Firebase Cloud Messaging) ----------
self.addEventListener('push', (e) => {
  let p = {};
  try { p = e.data ? e.data.json() : {}; } catch { p = { notification: { body: e.data && e.data.text() } }; }
  const n = p.notification || {};
  const d = p.data || {};
  const title = n.title || d.title || 'GIF-FGN';
  e.waitUntil(self.registration.showNotification(title, {
    body: n.body || d.body || '',
    icon: './icon-192.png',
    badge: './favicon.png',
    tag: d.id || undefined,
    data: { link: d.link || (p.fcmOptions && p.fcmOptions.link) || './' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const link = new URL(e.notification.data?.link || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) {
      if (c.url.startsWith(self.registration.scope)) { c.navigate(link); return c.focus(); }
    }
    return self.clients.openWindow(link);
  }));
});
