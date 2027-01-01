// 인터넷이 없어도 게임이 열리도록 파일을 탭에 저장해 둡니다.
const CACHE = 'princess-salon-v10-land';
const FILES = ['./', './index.html', './doll3d.js', './art2d.js', './three.min.js', './manifest.webmanifest', './icon.svg', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 인터넷이 되면 새 파일을 받고, 안 되면 저장해 둔 파일을 씁니다.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || e.request.url.startsWith('https://api.github.com/')) return;   // 놀이 기록 모으기는 늘 새로
  e.respondWith(
    fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
