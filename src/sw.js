// Vite prepends the file list and its content hash on each production build.
const prefix = 'yoshizawa-' + self.registration.scope + '-'
const cacheName = prefix + version
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(files)))
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== cacheName) await caches.delete(name)
      }
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName)
      const response = await cache.match(event.request.mode === 'navigate' ? './index.html' : event.request, {
        ignoreSearch: true,
        ignoreVary: true,
      })
      return response ?? fetch(event.request)
    })(),
  )
})
