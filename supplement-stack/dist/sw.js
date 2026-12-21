const cacheName = 'lorenzo-planner-studio16';
const files = [
  './util.js?v=10',
  './evidence.js?v=13',
  './composition.js?v=16',
  './label.js?v=13',
  './fndds.js?v=10',
  './',
  './studio.css?v=16',
  './dm-sans.woff2',
  './style.css?v=16',
  './app.js?v=16',
  './notifications.js?v=16',
  './reminder-plan.js?v=16',
  './data.js?v=7e',
  './model.js?v=7e',
  './carry.js?v=16',
  './graphs.js?v=16',
  './visual.js?v=9',
  './information.js?v=16',
  './adaptive.js?v=16',
  './routine-ui.js?v=16',
  './store.js?v=16',
  './hydration-ui.js?v=16',
  './hydration-plan.js?v=16',
  './hydration-chart.js?v=16',
  './nutrition.css?v=16',
  './nutrition.js?v=16',
  './meals.js?v=7e',
  './meal-review.js?v=16',
  './food-guide.js?v=7e',
  './japan.js',
  './survey.js',
  './pantry.js?v=7e',
  './foods.js?v=7e',
  './references.js?v=16',
  './recognition.js?v=16',
  './manifest.webmanifest',
  './icon-192.png?v=7e',
  './icon-512.png?v=7e',
];
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(cacheName)
      .then((cache) =>
        cache.addAll(
          files.map((path) => new Request(new URL(path, self.registration.scope), { cache: 'reload' })),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith('lorenzo-planner-') && name !== cacheName) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  const cache = caches.open(cacheName);
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await (await cache).match('./')) || Response.error()),
    );
    return;
  }
  // Cache known, versioned shell assets. External links go directly to their hosts.
  if (files.some((file) => new URL(file, self.registration.scope).href === request.url)) {
    event.respondWith((async () => (await (await cache).match(request)) || fetch(request))());
  }
});
self.addEventListener('push', (event) => {
  const data = event.data.json();
  const drink = data.ml ? 'Water · ' + data.ml + ' ml if thirsty.' : 'Water break, if you’re thirsty.';
  const messages = {
    1: drink,
    2: 'Your supplement schedule has an open entry.',
    3: drink + ' Check your supplement timeline.',
  };
  event.waitUntil(
    self.registration.showNotification('Lorenzo Stack', {
      body: data.test ? 'Notifications are working.' : messages[data.mask],
      icon: '/icon-192.png?v=7e',
      tag: data.tag,
      data,
    }),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const app = windows.find((w) => new URL(w.url).pathname === '/');
      if (app) {
        await app.focus();
        app.postMessage({ ...data, type: 'open-reminder' });
      } else {
        const params = new URLSearchParams({
          reminder: data.test ? 'test' : data.minute,
          date: data.date || '',
        });
        await self.clients.openWindow('/?' + params);
      }
    })(),
  );
});
