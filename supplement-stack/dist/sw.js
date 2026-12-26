const cacheName = 'lorenzo-planner-integrated21u';
const files = [
  './trace-reference.js?v=20j',
  './trace-food.js?v=20j',
  './portion-edits.js?v=21s',
  './motion.js?v=19m',
  './motion.css?v=21n',
  './dairy-profile.js?v=18b',
  './prepared-profile.js?v=21u',
  './household.js?v=21u',
  './household-data.js?v=21r',
  './bakery-reference.js?v=20n',
  './drink-units.js?v=20n',
  './bakery-adapter.js?v=21u',
  './cafe-question.js?v=20n',
  './ordinary-recipes.js?v=21u',
  './meal-checks.js?v=21r',
  './plate-weights.js?v=21u',
  './optical-meal.js?v=21u',
  './product-proof.js?v=21n',
  './ciqual.js?v=18',
  './ciqual-data.js?v=18',
  './package-column.js?v=21u',
  './pack-minerals.js?v=21u',
  './dining-language.js?v=21u',
  './dining-search.js?v=21u',
  './venue-directory.js?v=18c',
  './indus.js?v=18c',
  './dining-yield.js?v=18',
  './dish-profile.js?v=21u',
  './regional-table.js?v=20n',
  './reference-check.js?v=21u',
  './menu-camera.js?v=21u',
  './menu-nutrients.js?v=21n',
  './publisher-index.js?v=18',
  './food-web.js?v=21u',
  './food-gaps.js?v=21n',
  './us-iodine.js?v=20n',
  './order-review.js?v=21s',
  './meal-sources.js?v=21u',
  './restaurant-data.js?v=18',
  './restaurants.js?v=18',
  './italy-data.js?v=18',
  './italian-web.js?v=18',
  './philippines.js?v=21u',
  './package-community.js?v=18',
  './package-index.js?v=18',
  './package-europe.js?v=18',
  './package-art.js?v=18',
  './package-match.js?v=21u',
  './package-portions.js?v=21u',
  './catalogue.js?v=21u',
  './backup.js?v=21n',
  './world.js?v=21n',
  './world-data.js?v=18',
  './world-sources.txt',
  './norway.js?v=18',
  './norway-data.js?v=18',
  './norway-sources.txt',
  './menu-jp.js?v=18',
  './resolver.js?v=21u',
  './weighed-language.js?v=20b',
  './weighed-terms.js?v=20b',
  './analytics.js?v=21n',
  './util.js?v=21n',
  './evidence.js?v=21u',
  './mixed.js?v=21n',
  './identities.js?v=21n',
  './composition.js?v=21u',
  './label.js?v=21u',
  './fndds.js?v=10',
  './',
  './glacier18.css?v=18',
  './precision18.css?v=21s',
  './studio.css?v=16',
  './design17.css?v=17',
  './controls17.css?v=17',
  './entry17.css?v=21r',
  './analytics17.css?v=17',
  './dm-sans.woff2',
  './style.css?v=16',
  './app.js?v=21u',
  './notifications.js?v=18',
  './reminder-plan.js?v=21n',
  './data.js?v=7e',
  './model.js?v=7e',
  './carry.js?v=18',
  './graphs.js?v=21n',
  './visual.js?v=9',
  './information.js?v=18',
  './adaptive.js?v=21n',
  './routine-ui.js?v=21n',
  './store.js?v=21n',
  './hydration-ui.js?v=21n',
  './hydration-plan.js?v=18',
  './hydration-chart.js?v=21n',
  './nutrition.css?v=16',
  './nutrition.js?v=21u',
  './meals.js?v=21n',
  './meal-review.js?v=21u',
  './food-guide.js?v=7e',
  './japan.js',
  './survey.js',
  './pantry.js?v=7e',
  './foods.js?v=7e',
  './references.js?v=21n',
  './recognition.js?v=21u',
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
    // A gateway can return a valid HTTP error page on a weak connection.
    // Keep the installed app usable at its entry points, including reminder links.
    const path = new URL(request.url).pathname;
    const scope = new URL(self.registration.scope).pathname;
    if (path !== scope && path !== scope + 'index.html') return;
    event.respondWith((async () => {
      let response;
      try {
        response = await fetch(request);
        if (response.status < 500 && response.status !== 408) return response;
      } catch {}
      return (await (await cache).match('./')) || response || Response.error();
    })());
    return;
  }
  // Cache known, versioned shell assets. External links go directly to their hosts.
  if (files.some((file) => file !== './' && new URL(file, self.registration.scope).href === request.url)) {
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
