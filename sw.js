// Keeps the program on the device so that it opens without a connection.
// Your parts are not in here, they are in the browser database.
const CACHE = 'bikebuildlist-499ba4ba51';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-tab.png', 'base.css', 'web.css', 'ios.css', 'icons/add.svg', 'icons/back.svg', 'icons/box.svg', 'icons/brakes.svg', 'icons/builds.svg', 'icons/camera.svg', 'icons/check.svg', 'icons/clear.svg', 'icons/close.svg', 'icons/cockpit.svg', 'icons/drivetrain.svg', 'icons/edit.svg', 'icons/filter.svg', 'icons/folder.svg', 'icons/frame.svg', 'icons/globe.svg', 'icons/icon-app.svg', 'icons/icon-tab.svg', 'icons/logo.svg', 'icons/njs.svg', 'icons/parts.svg', 'icons/photo.svg', 'icons/restore.svg', 'icons/search-field-dark.svg', 'icons/search-field.svg', 'icons/search.svg', 'icons/settings.svg', 'icons/sidebar.svg', 'icons/tag.svg', 'icons/tools.svg', 'icons/trash.svg', 'icons/wheels.svg'];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => /^(bikebuildlist|buildlist|bikeparts)-/.test(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || e.request.url.includes('/test/')) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, {ignoreSearch: true})).then(hit => hit || fetch(e.request)));
});
