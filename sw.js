// Replaced by scripts/offline.mjs during the Pages build.
const name = 'slovo-preview-3a0871b5e094a0a6';
const files = ["index.html","app.webmanifest","slovo.png","assets/assets/audio/matthew-5-12.c96907d8853bca9aeca2039657ff0999.mp3","assets/assets/audio/matthew-5-3.01e36e593643e25e3f3fb87675950b85.mp3","assets/assets/audio/matthew-5-4.b06ca6e377345e206538b86a53d61f6e.mp3","assets/assets/audio/matthew-5-5.b91e88a2eef529866585d7e63d093764.mp3","assets/assets/audio/matthew-5-6.9975df2e001ed7f9802ee6a4ef5bb61b.mp3","assets/assets/audio/matthew-5-7.953733cfcb33b07630713dfa176d96d3.mp3","assets/assets/audio/matthew-5-8.b094500a6d775039aae9400741bb0df3.mp3","assets/assets/audio/psalm-022.e162423311fbcba179104835ee0352d5.mp3","assets/assets/audio/psalm-116.20d812512c778eebaf19a6ba3fdc3383.mp3","assets/assets/audio/psalm-150.232663450ee16e33b41c591f49430c4e.mp3","_expo/static/js/web/index-a6c08ac00e631e0b2ac5bbbeaf7a636c.js","assets/node_modules/@expo-google-fonts/lora/400Regular/Lora_400Regular.7637dfac7457920e0367967d608ee3a8.ttf","assets/node_modules/@expo-google-fonts/lora/500Medium/Lora_500Medium.2e5042f11715005795c8ed4ba772b40e.ttf"];
const home = new URL('index.html', self.registration.scope).href;
const urls = new Set(files.map((path) => new URL(path, self.registration.scope).href));

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        files.map((path) => new Request(new URL(path, self.registration.scope), { cache: 'reload' })),
      );
      await self.skipWaiting();
    })(),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith('slovo-preview-') && key !== name) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

async function respond(request, isHome) {
  const cache = await caches.open(name);
  if (isHome) {
    try {
      const current = await fetch(request);
      if (current.ok) return current;
    } catch {}
    return (await cache.match(home)) || Response.error();
  }
  const hit = await cache.match(request.url);
  if (!hit) return fetch(request);
  const range = request.headers.get('range');
  if (!range) return hit;
  const match = range.match(/^bytes=(\d+)-(\d*)$/);
  if (!match) return fetch(request);
  const bytes = await hit.arrayBuffer();
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), bytes.byteLength - 1) : bytes.byteLength - 1;
  if (start > end)
    return new Response(null, {
      status: 416,
      headers: { 'Content-Range': 'bytes */' + bytes.byteLength },
    });
  return new Response(bytes.slice(start, end + 1), {
    status: 206,
    headers: {
      'Accept-Ranges': 'bytes',
      'Content-Type': hit.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.byteLength,
      'Content-Length': String(end - start + 1),
    },
  });
}
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  url.search = '';
  const isHome =
    request.mode === 'navigate' && (url.href === home || url.href === self.registration.scope);
  if (isHome || urls.has(request.url)) event.respondWith(respond(request, isHome));
});
