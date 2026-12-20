// Offline support for Aether. Bump CACHE when you change files to force a refresh.
const CACHE = 'aether-v532';
const FILES = ["./", "./index.html", "./core.js?v=532", "./app.js?v=532", "./manifest.webmanifest", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./lib/katex.css", "./lib/katex.js", "./lib/pdf.mjs", "./lib/pdf.worker.mjs", "./prepa.ics", "./audio/v1.m4a", "./audio/v10.m4a", "./audio/v11.m4a", "./audio/v12.m4a", "./audio/v13.m4a", "./audio/v14.m4a", "./audio/v15.m4a", "./audio/v16.m4a", "./audio/v17.m4a", "./audio/v18.m4a", "./audio/v19.m4a", "./audio/v2.m4a", "./audio/v20.m4a", "./audio/v21.m4a", "./audio/v3.m4a", "./audio/v4.m4a", "./audio/v5.m4a", "./audio/v6.m4a", "./audio/v7.m4a", "./audio/v8.m4a", "./audio/v9.m4a"];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, {cache: 'reload'})).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (/\/sw\.js$/.test(new URL(req.url).pathname)) return; // the version check must always see the live file
  if (req.mode === 'navigate' || new URL(req.url).pathname.endsWith('/')) {
    // v373: cache first so the app opens instantly; the fresh copy is fetched in the background for next time.
    // New versions are detected by the page (sw.js version check) and installed in the background, then the page reloads.
    e.respondWith((async () => {
      const cached = await caches.match(req, {ignoreSearch: true}) || await caches.match('./index.html');
      const net = fetch(req, {cache: 'no-cache'}).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; });
      if (cached) { e.waitUntil(net.catch(() => {})); return cached; }
      try { return await net; } catch (err) { return new Response('Offline', {status: 503}); }
    })());
    return;
  }
  if (/\.(json|ics|html)$/.test(new URL(req.url).pathname)) {
    e.respondWith(fetch(req, {cache: 'no-cache'}).then(res => { if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => caches.match(req, {ignoreSearch: true})));
    return;
  }
  e.respondWith(
    caches.match(req, {ignoreSearch: true}).then(cached => {
      const net = fetch(req).then(res => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }).catch(() => cached || (req.mode === 'navigate' ? caches.match('./index.html') : undefined));
      return cached || net;
    })
  );
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch (x) { d = {title: 'Aether', body: e.data ? e.data.text() : ''}; }
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.title || 'Aether', {body: d.body || '', tag: d.key || 'aether', renotify: true, icon: 'icon-192.png', data: {go: d.go || ''}}),
    caches.open(CACHE).then(c => c.put('./__lastpush', new Response(String(Date.now())))).catch(() => {})
  ]));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const go = (e.notification.data && e.notification.data.go) || '';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => { for (const c of l) { if (go) c.postMessage({go: go}); if ('focus' in c) return c.focus(); } return self.clients.openWindow(go ? './#go=' + go : './'); }));
});
