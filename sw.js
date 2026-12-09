/* X 미디어 뷰어 — 서비스 워커: 앱 셸 오프라인 캐시 (v2: index.html은 네트워크 우선) */
const CACHE = 'xviewer-v2';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // API / 미디어는 항상 네트워크에서 (캐시 안 함)
  if (url.hostname.includes('fxtwitter.com') || url.hostname.includes('vxtwitter.com')
      || url.hostname.includes('twimg.com') || url.hostname.includes('x.com')) {
    return;
  }
  // index.html은 네트워크 우선 (업데이트가 바로 반영되게), 실패하면 캐시
  if (url.pathname === '/' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/x-media-viewer/')) {
    e.respondWith(
      fetch(e.request).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(e.request, copy));
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  // 나머지 앱 셸은 캐시 우선, 없으면 네트워크
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request))
  );
});
