// The service worker: makes the portal installable and its shell quick to open.
//
// It caches the program — never the account. The portal is online-only (D7.13):
// a balance read from a cache would be a balance that might be wrong, so nothing
// under the API path is ever stored or answered from here.
//
// Bump VERSION on every release; the old cache is dropped when the new worker
// takes over. test/shell.test.mjs fails if a file under src/ is missing below.

const VERSION = 'portal-0.7.10';

const SHELL = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'fonts/Vazirmatn-Regular.ttf',
  'fonts/Vazirmatn-Bold.ttf',
  'src/main.js',
  'src/config.js',
  'src/strings.js',
  'src/core/device.js',
  'src/core/dom.js',
  'src/core/install.js',
  'src/core/jalali.js',
  'src/core/money.js',
  'src/core/person.js',
  'src/core/pin.js',
  'src/core/quantity.js',
  'src/core/store.js',
  'src/core/uuid.js',
  'src/api/client.js',
  'src/api/errors.js',
  'src/api/http_transport.js',
  'src/api/mock_data.js',
  'src/api/mock_server.js',
  'src/api/models.js',
  'src/screens/activate.js',
  'src/screens/addresses.js',
  'src/screens/level.js',
  'src/screens/points.js',
  'src/screens/checkout.js',
  'src/screens/checks.js',
  'src/screens/dashboard.js',
  'src/screens/document.js',
  'src/screens/google.js',
  'src/screens/home.js',
  'src/screens/inbox.js',
  'src/screens/lock.js',
  'src/screens/messages.js',
  'src/screens/more.js',
  'src/screens/order_new.js',
  'src/screens/orders.js',
  'src/screens/parts.js',
  'src/screens/pin_form.js',
  'src/screens/profile.js',
  'src/screens/settings.js',
  'src/screens/statement.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== VERSION).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  const shellPath = url.origin === self.location.origin && !url.pathname.includes('/api/');
  if (request.method !== 'GET' || !shellPath) return; // straight to the network

  // Network first, so a release is seen at once; the cache is for a weak signal.
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(VERSION).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request, { ignoreSearch: true }).then((hit) => hit ?? Response.error())),
  );
});
