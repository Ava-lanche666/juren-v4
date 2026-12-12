/* 聚仁 · Service Worker
 * 只缓存应用外壳，不缓存错题/日程 API 与天气。
 * 所有业务数据在 localStorage 的加密仓库里，离线也能打开。
 */

const CACHE = 'juren-shell-v83';
const SHELL = [
  './assets/studio.css?v=83',
  './js/quotes.js?v=83',
  './js/pop909.js?v=83',
  './js/refraction.js?v=83',
  './assets/atelier.css?v=81.2',
  './js/preferences.js?v=82',
  './assets/art/aurora-study.webp',
  './assets/art/aurora.webp',
  './assets/art/custom-study.webp',
  './assets/art/custom.svg',
  './assets/art/forest-study.webp',
  './assets/art/forest.webp',
  './assets/art/graphite-study.webp',
  './assets/art/graphite.webp',
  './assets/art/night-study.webp',
  './assets/art/night.webp',
  './assets/art/plum-study.webp',
  './assets/art/plum.webp',
  './assets/art/revolution-study.webp',
  './assets/art/revolution.webp',
  './assets/art/sky-study.webp',
  './assets/art/sky.webp',
  './assets/art/warm-study.webp',
  './assets/art/warm.webp',
  './assets/prism.css?v=80',
  './js/tutor.js?v=80',
  './js/playroom.js?v=79',
  './assets/moments.css?v=79',
  './js/moments.js?v=79',
  './js/week-tools.js?v=77',
  './assets/fracture-hairline.svg',
  './assets/fracture-ice.svg',
  './assets/fracture-crystal.svg',
  './assets/fracture-prism.svg',
  './assets/dawn.webp',
  './assets/daily.css?v=77',
  './assets/coach-owl.webp',
  './assets/calendar.css?v=82',
  './js/calendar.js?v=82',
  './js/fog.js?v=82',
  './assets/fracture.css?v=46',
  './assets/glass.css?v=75',
  './assets/juren.css?v=69',
  './assets/levels.css?v=48',
  './assets/math/katex.min.css',
  './assets/math/katex.min.js',
  './assets/personalize.css?v=77',
  './assets/plum.css?v=34',
  './assets/premium.css?v=36',
  './assets/question-photo.css?v=25',
  './assets/study-tools.css?v=71',
  './assets/themes.css?v=25',
  './assets/warm.css?v=25',
  './assets/week-agenda.css?v=64',
  './document.html',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './index.html',
  './js/ai.js?v=80',
  './js/coach-local.js?v=80',
  './js/app.js?v=83',
  './js/archive-reader.js?v=66',
  './js/archive-ui.js?v=66',
  './js/archive-worker.js?v=66',
  './js/calculator-equations.js?v=68',
  './js/calculator-display.js?v=67',
  './js/equation-input.js?v=66',
  './js/ink-eraser.js?v=66',
  './js/crypto.js',
  './js/data.js?v=49',
  './js/day-plan.js?v=61',
  './js/dock-lens.js?v=65',
  './js/icons.js?v=69',
  './js/ink-client.js?v=67',
  './js/ink-recognition.js?v=67',
  './js/ink-two-z.js?v=67',
  './js/ink-worker.js?v=67',
  './js/levels.js',
  './js/local-math.js?v=72',
  './js/local-math.js?v=80',
  './js/math-engine.js?v=69',
  './js/math-worker.js?v=69',
  './js/music-custom.js?v=83',
  './js/music-dock.js?v=83',
  './js/music-index.js?v=61',
  './js/music-library.js?v=61',
  './js/music-player.js?v=83',
  './js/music-render-worker.js?v=83',
  './js/sung-lyrics.js?v=62',
  './js/vendor/chimera-midi.js?v=60',
  './js/parser.js',
  './js/question-image.js?v=55',
  './js/remember.js',
  './js/store.js?v=79',
  './js/structured-ink.js?v=66',
  './js/study-tools.js?v=72',
  './js/theme.js?v=81.2',
  './js/vendor/inflate.mjs',
  './js/vendor/nerdamer.mjs',
  './js/wallpaper-colors.js?v=62',
  './js/weather.js',
  './manifest.webmanifest',
  './music.html',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(SHELL.map(path => new Request(new URL(path, self.location.href), {cache:'reload'}))))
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
  let response = await cache.match(request.url);
  if (!response) {
    try {
      response = await fetch(new Request(request.url, {credentials:'same-origin'}));
      if (!response.ok || response.status !== 200) return fetch(request);
      await cache.put(request.url, response.clone()).catch(() => {});
    } catch { return fetch(request); }
  }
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
      fetch(req, { cache: 'no-store', signal: AbortSignal.timeout?.(4500) })
        .then((res) => {
          const copy = res.clone();
          if (res.ok) caches.open(CACHE).then((cache) => cache.put(page, copy)).catch(() => {});
          if (res.status >= 500) throw Error('页面暂时不可用');
          return res;
        })
        .catch(() => caches.match(page).then((hit) => hit || (page === './index.html' ? caches.match('./') : Response.error()))),
    );
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const cached = await cache.match(req);
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok && res.status === 200) await cache.put(req, res.clone()).catch(() => {});
    return res;
  })());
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
