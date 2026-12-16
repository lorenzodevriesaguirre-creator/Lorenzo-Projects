const cacheName = 'lorenzo-planner-7a';
const files = [
  './',
  './style.css?v=7a',
  './app.js?v=7a',
  './notifications.js?v=7a',
  './reminder-plan.js?v=7a',
  './data.js?v=7a',
  './model.js?v=7a',
  './carry.js?v=7a',
  './graphs.js?v=7a',
  './visual.js?v=7a',
  './information.js?v=7a',
  './adaptive.js?v=7a',
  './routine-ui.js?v=7a',
  './store.js?v=7a',
  './hydration-ui.js?v=7a',
  './hydration-plan.js?v=7a',
  './hydration-chart.js?v=7a',
  './nutrition.css?v=7a',
  './nutrition.js?v=7a',
  './meals.js?v=7a',
  './meal-review.js?v=7a',
  './food-guide.js?v=7a',
  './japan.js',
  './pantry.js?v=7a',
  './foods.js?v=7a',
  './references.js?v=7a',
  './recognition.js?v=7a',
  './manifest.webmanifest',
  './icon-192.png?v=7a',
  './icon-512.png?v=7a',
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
      icon: '/icon-192.png?v=7a',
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
