// 앱 화면 파일을 저장해 두고 빠르게 열어요. 데이터(구글 시트)는 저장하지 않아요.
const CACHE = 'raon-v3';
const SHELL = ['./', 'index.html', 'config.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 같은 사이트 파일만: 인터넷이 되면 항상 서버에서 새 파일(브라우저 임시 저장 무시), 안 되면 저장해 둔 파일
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  const net = fetch(e.request.url, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  });
  // 인터넷이 느리면 2초만 기다리고 저장해 둔 화면을 먼저 보여 줘요(새 파일은 뒤에서 받아 두어요)
  const late = new Promise(r => setTimeout(r, 2000)).then(() => caches.match(e.request));
  e.respondWith(
    Promise.race([net.catch(() => null), late]).then(r => r || net)
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
  e.waitUntil(net.catch(() => {}));
});
