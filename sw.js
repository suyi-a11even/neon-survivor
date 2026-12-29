const CACHE = 'neon-survivor-v1';
const ASSETS = [
  './',
  './index.html',
  './style.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/main.js',
  './src/config.js',
  './src/math.js',
  './src/input.js',
  './src/player.js',
  './src/enemies.js',
  './src/spawner.js',
  './src/collision.js',
  './src/pool.js',
  './src/bullets.js',
  './src/gems.js',
  './src/skills.js',
  './src/weapons.js',
  './src/boss.js',
  './src/format.js',
  './src/storage.js',
  './src/game.js',
  './src/particles.js',
  './src/audio.js',
  './src/poster.js',
  './src/render.js',
  './src/ui.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request).then((hit) => hit || fetch(e.request))
  );
});
