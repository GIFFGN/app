// Permite instalar la app, abrirla aunque falle la conexión y recibir notificaciones.
// Siempre intenta descargar la versión más nueva primero (red primero).
const CACHE = 'gif-app-v27.16';
// v23.1: imágenes fijas que se guardan al instalar (así no faltan aunque falle la red)
const ROLES = ['admin', 'club', 'ctgn', 'directivo', 'externo', 'juez', 'personal', 'presidente', 'tecnico'];
const PRE = ROLES.flatMap((r) => ['eu', 'es'].map((l) => `./rol-${r}-${l}.png`))
  // v27.1: también las imágenes de las disciplinas del inicio
  .concat(['natacion', 'waterpolo', 'artistica', 'salvamento', 'federacion', 'podcast'].map((d) => `./disc-${d}.webp`));
self.addEventListener('install', (e) => e.waitUntil(
  caches.open(CACHE).then((c) => Promise.all(PRE.map((u) => c.add(u).catch(() => null)))).then(() => self.skipWaiting())
));
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const img = /\.(png|jpe?g|webp|gif|svg|ttf|woff2?)$/i.test(url.pathname);
  if (img) {
    // v23.1: imágenes y tipografías: primero lo guardado (sin mirar ?v=…), si no, la red; nunca se devuelve una página en su lugar
    e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); }
      return res;
    })));
    return;
  }
  // v27.5: «no-cache» = preguntar siempre al servidor si hay versión nueva (GitHub Pages deja los archivos 10 min en la caché del navegador)
  e.respondWith(
    fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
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
