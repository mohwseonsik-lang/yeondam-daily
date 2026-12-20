const scope = self.registration.scope
const prefix = 'yeondam:' + scope + ':shell:'
const shell = prefix + '262c89273bba9635'
const pages = 'yeondam:' + scope + ':issues'
const assets = ['index.html','manifest.webmanifest','cover.jpg','icon-192.png','icon-512.png']
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(shell)
  await cache.addAll(assets.map(name => new Request(scope + name, {cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith(prefix) && key !== shell) await caches.delete(key)
  }
  await self.clients.claim()
  for (const client of await self.clients.matchAll()) {
    const url = cacheUrl(client.url)
    if (isIssue(url)) await load(url, pages)
  }
})()))
function cacheUrl(url) {
  return url.split(/[?#]/, 1)[0]
}
function isIssue(url) {
  return url.startsWith(scope) && /^issues\/\d{4}-\d\d-\d\d(-am)?\.html$/.test(url.slice(scope.length))
}
async function load(url, name) {
  const cache = await caches.open(name)
  try {
    const response = await fetch(url, {cache:'no-cache'})
    if (response.ok) await cache.put(url, response.clone()).catch(() => {})
    else if (response.status === 404) await cache.delete(url)
    return response
  } catch (error) {
    return (await cache.match(url)) || Response.error()
  }
}
self.addEventListener('fetch', event => {
  const url = cacheUrl(event.request.url)
  if (event.request.method !== 'GET' || !url.startsWith(scope)) return
  const path = url.slice(scope.length)
  if (!path || path === 'index.html') event.respondWith(load(scope + 'index.html', shell))
  else if (isIssue(url)) event.respondWith(load(url, pages))
  else if (assets.includes(path)) event.respondWith(
    caches.open(shell).then(async cache => (await cache.match(url)) || fetch(event.request)))
})
