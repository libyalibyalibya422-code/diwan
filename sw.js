// Service worker: يجعل «ديوان فين» يعمل بلا إنترنت.
// غيّر رقم VERSION عند كل تحديث للتطبيق ليصل التحديث للهاتف.
const VERSION = 'diwan-fin-v1';
const CORE = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './maskable-512.png', './apple-touch-icon.png'];
const XLSX = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; // لتصدير Excel

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    try { await c.add(new Request(XLSX, {mode: 'no-cors'})); } catch (_) {}  // اختياري
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/index.html');
  if (isPage) {  // الصفحة: الأحدث من الشبكة، وإن لم يوجد إنترنت فالنسخة المخزّنة
    e.respondWith((async () => {
      try {
        const r = await fetch(req);
        const c = await caches.open(VERSION); c.put('./index.html', r.clone());
        return r;
      } catch (_) { return (await caches.match('./index.html')) || Response.error(); }
    })());
    return;
  }
  e.respondWith((async () => {  // بقية الملفات: من المخزّن أولاً
    const hit = await caches.match(req);
    if (hit) return hit;
    try {
      const r = await fetch(req);
      if (r && (r.ok || r.type === 'opaque')) (await caches.open(VERSION)).put(req, r.clone());
      return r;
    } catch (_) { return Response.error(); }
  })());
});
      
