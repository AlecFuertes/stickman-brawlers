// Minimal pass-through Service Worker for Android PWA Install support.
// Always fetches live network files so GitHub Pages updates appear immediately.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (event) => {
    event.respondWith(fetch(event.request));
});
