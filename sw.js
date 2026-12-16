// Service worker for سنتر الكرامة التعليمي
// الصفحة بتتخزن على الجهاز وتفتح بدون نت. ولما في نت بتتحمل آخر نسخة على طول.
const CACHE = 'karama-v3';
const CORE = ['./', './index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('karama-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function save(req, res) {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!same && !fonts) return; // روابط واتساب والخريطة والسوشيال بتفتح عادي

  if (same) {
    // الأحدث لما في نت (من غير ما نعتمد على كاش المتصفح)، والمخزن لما مفيش
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => save(req, res))
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then(
            (m) => m || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error())
          )
        )
    );
  } else {
    // الخطوط: من المخزن الأول
    e.respondWith(caches.match(req).then((m) => m || fetch(req).then((res) => save(req, res))));
  }
});
