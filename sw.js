const CACHE_NAME = 'korvexa-v4.7-cache';
const ASSETS = [
  './',
  './index.html',
  './portal.html',
  './app.html',
  './manifest.json'
];

// تثبيت وحفظ الملفات الأساسية في الجهاز
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// تفعيل النسخة الجديدة وحذف الكاش القديم
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
    ))
  );
});

// العمل من الإنترنت أولاً، وفي حال انقطاعه التشغيل من ذاكرة الجهاز
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then(res => {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
