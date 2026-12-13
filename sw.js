// 우리동네 소리마실 - 오프라인 처리
// 사이트 파일(아이콘 등)을 바꾸면 아래 버전 숫자를 하나 올려요.
const CACHE = 'sorimasil-v3';
const SHELL = [
  './',
  'index.html',
  'privacy.html',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png',
  'favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 카카오맵, 글꼴, 모두의 지도 서버 같은 바깥 주소는 건드리지 않아요.
  if (url.origin !== self.location.origin) return;
  // 운영실 페이지는 저장하지 않아요.
  if (url.pathname.endsWith('/admin.html')) return;

  // 페이지는 항상 서버에 새 버전이 있는지 확인하고, 인터넷이 없을 때만 저장해둔 걸 보여줘요.
  // (브라우저가 예전 페이지를 10분쯤 기억하는 걸 막으려고 no-cache로 받아요)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }))
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')))
    );
    return;
  }

  // 아이콘 같은 파일은 저장해둔 걸 먼저 써요.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(req, copy));
      }
      return res;
    }))
  );
});
