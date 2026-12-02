/* 聚仁 · Service Worker
 * 只缓存应用外壳，不缓存错题/日程 API 与天气。
 * 所有业务数据在 localStorage 的加密仓库里，离线也能打开。
 */

const CACHE = 'juren-shell-v62';
const SHELL = [
  './',
  './index.html',
  './music.html',
  './document.html',
  './assets/coach-avatar.webp',
  './js/sung-lyrics.js?v=62',
  './js/vendor/pinyin.mjs',
  './js/vendor/inflate.mjs',
  './js/wallpaper-colors.js?v=62',
  './assets/music/farewell.mp3',
  './assets/music/twinkle.mp3',
  './assets/music/sakura.mp3',
  './assets/music/daisy.mp3',
  './assets/music/farewell-complete.mp3',
  './assets/music/twinkle-vocal.mp3',
  './assets/music/mary-vocal.mp3',
  './assets/music/bridge-vocal.mp3',
  './assets/juren.css',
  './assets/juren.css?v=47',
  './assets/warm.css',
  './assets/warm.css?v=25',
  './assets/themes.css',
  './assets/themes.css?v=25',
  './assets/premium.css',
  './assets/premium.css?v=36',
  './assets/question-photo.css',
  './assets/question-photo.css?v=25',
  './assets/glass.css',
  './assets/glass.css?v=37',
  './assets/fracture.css',
  './assets/fracture.css?v=46',
  './assets/levels.css',
  './assets/levels.css?v=48',
  './assets/fracture-prism.svg',
  './assets/fracture-hairline.svg',
  './assets/fracture-ice.svg',
  './assets/fracture-crystal.svg',
  './assets/week-agenda.css',
  './assets/week-agenda.css?v=25',
  './assets/personalize.css',
  './assets/personalize.css?v=32',
  './assets/plum.css',
  './assets/plum.css?v=34',
  './assets/plum-art.webp',
  './assets/plum-branch.svg',
  './assets/people-emblem.png',
  './assets/people-login.webp',
  './assets/people-portrait.webp',
  './assets/people-collective.webp',
  './assets/zhixu.css',
  './js/app.js',
  './js/app.js?v=62',
  './js/levels.js',
  './js/study-tools.js?v=62',
  './js/study-tools.js?v=61',
  './js/structured-ink.js?v=58',
  './js/music-dock.js?v=62',
  './js/music-player.js?v=62',
  './js/music-custom.js?v=62',
  './js/music-library.js?v=61',
  './js/music-index.js?v=61',
  './js/day-plan.js?v=61',
  './js/local-math.js?v=61',
  './js/math-worker.js?v=61',
  './js/math-engine.js?v=61',
  './js/vendor/nerdamer.mjs',
  './js/ink-client.js?v=61',
  './js/ink-worker.js?v=61',
  './js/ink-recognition.js?v=61',
  './js/vendor/ink2latex/features.js',
  './js/vendor/ink2latex/photo.js',
  './js/vendor/ink2latex/vocab.json',
  './js/vendor/ink2latex/ort.wasm.min.mjs',
  './js/vendor/ink2latex/ort-wasm-simd-threaded.mjs',
  './js/music-render-worker.js?v=62',
  './js/vendor/chimera-midi.js?v=60',
  './assets/study-tools.css?v=62',
  './js/question-image.js',
  './js/question-image.js?v=55',
  './js/theme.js',
  './js/theme.js?v=62',
  './js/remember.js',
  './js/store.js',
  './js/store.js?v=50',
  './js/crypto.js',
  './js/parser.js',
  './js/data.js',
  './js/data.js?v=49',
  './js/ai.js?v=61',
  './js/weather.js',
  './js/icons.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon-32.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('juren-shell-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function respondToMusic(request) {
  const cache = await caches.open(CACHE);
  const response = await cache.match(request.url);
  if (!response) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return fetch(request);
  const blob = await response.blob();
  const start = match[1] ? Number(match[1]) : Math.max(0, blob.size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]),blob.size-1) : blob.size-1;
  if (start > end || start >= blob.size) return new Response(null, {
    status:416, headers:{'Content-Range':'bytes */' + blob.size},
  });
  return new Response(blob.slice(start,end+1), {
    status:206, headers:{
      'Content-Type':'audio/mpeg', 'Accept-Ranges':'bytes',
      'Content-Range':`bytes ${start}-${end}/${blob.size}`, 'Content-Length':String(end-start+1),
    },
  });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // 模型网关、天气、任何第三方请求都不经过缓存
  if (url.pathname.startsWith('/api/') || url.origin !== self.location.origin) return;

  if (url.pathname.startsWith(new URL('./assets/music/', self.registration.scope).pathname)) {
    event.respondWith(respondToMusic(req));
    return;
  }

  if (req.mode === 'navigate') {
    const page = ['./music.html','./document.html','./index.html'].find(path =>
      url.pathname === new URL(path,self.registration.scope).pathname)
      || (url.pathname === new URL('./',self.registration.scope).pathname ? './index.html' : null);
    if (!page) return;
    event.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((cache) => cache.put(page, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(page).then((hit) => hit || (page === './index.html' ? caches.match('./') : Response.error()))),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    }),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || './#timeline', self.registration.scope).href;
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      const existing = list.find((c) => c.url.startsWith(self.registration.scope));
      if (existing) {
        existing.navigate(target);
        return existing.focus();
      }
      return clients.openWindow(target);
    }),
  );
});
