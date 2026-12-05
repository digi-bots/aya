/* AYAᴎ installability service worker. Network-first shell; no customer data is cached. */
self.addEventListener('install', event => { self.skipWaiting(); });
self.addEventListener('activate', event => { event.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  event.respondWith(fetch(event.request).catch(() => {
    if (event.request.mode === 'navigate') return new Response('AYAᴎ is temporarily offline. Please reconnect and try again.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    return Response.error();
  }));
});
