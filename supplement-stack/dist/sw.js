const cacheName = 'lorenzo-planner-studio18c';
const files = [
  './dairy-profile.js?v=18b',
  './prepared-profile.js?v=18b',
  './household.js?v=18c',
  './household-data.js?v=18',
  './ordinary-recipes.js?v=18',
  './meal-checks.js?v=18c',
  './optical-meal.js?v=18c',
  './product-proof.js?v=18',
  './ciqual.js?v=18',
  './ciqual-data.js?v=18',
  './package-column.js?v=18',
  './pack-minerals.js?v=18b',
  './dining-language.js?v=18c',
  './dining-search.js?v=18c',
  './venue-directory.js?v=18c',
  './indus.js?v=18c',
  './dining-yield.js?v=18',
  './dish-profile.js?v=18',
  './reference-check.js?v=18',
  './menu-camera.js?v=18c',
  './menu-nutrients.js?v=18c',
  './publisher-index.js?v=18',
  './food-web.js?v=18c',
  './food-gaps.js?v=18',
  './order-review.js?v=18',
  './meal-sources.js?v=18c',
  './restaurant-data.js?v=18',
  './restaurants.js?v=18',
  './italy-data.js?v=18',
  './italian-web.js?v=18',
  './philippines.js?v=18',
  './package-community.js?v=18',
  './package-index.js?v=18',
  './package-europe.js?v=18',
  './package-art.js?v=18',
  './package-match.js?v=18',
  './package-portions.js?v=18',
  './catalogue.js?v=18',
  './backup.js?v=18',
  './world.js?v=18',
  './world-data.js?v=18',
  './world-sources.txt',
  './norway.js?v=18',
  './norway-data.js?v=18',
  './norway-sources.txt',
  './menu-jp.js?v=18',
  './resolver.js?v=18',
  './analytics.js?v=18',
  './util.js?v=10',
  './evidence.js?v=18',
  './mixed.js?v=18',
  './identities.js?v=18',
  './composition.js?v=18',
  './label.js?v=18',
  './fndds.js?v=10',
  './',
  './glacier18.css?v=18',
  './precision18.css?v=18',
  './studio.css?v=16',
  './design17.css?v=17',
  './controls17.css?v=17',
  './entry17.css?v=17',
  './analytics17.css?v=17',
  './dm-sans.woff2',
  './style.css?v=16',
  './app.js?v=18c',
  './notifications.js?v=18',
  './reminder-plan.js?v=18',
  './data.js?v=7e',
  './model.js?v=7e',
  './carry.js?v=18',
  './graphs.js?v=18',
  './visual.js?v=9',
  './information.js?v=18',
  './adaptive.js?v=18',
  './routine-ui.js?v=18',
  './store.js?v=18',
  './hydration-ui.js?v=18',
  './hydration-plan.js?v=18',
  './hydration-chart.js?v=18',
  './nutrition.css?v=16',
  './nutrition.js?v=18c',
  './meals.js?v=18',
  './meal-review.js?v=18c',
  './food-guide.js?v=7e',
  './japan.js',
  './survey.js',
  './pantry.js?v=7e',
  './foods.js?v=7e',
  './references.js?v=18',
  './recognition.js?v=18c',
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
