// Hand-rolled service worker (no Workbox/vite-plugin-pwa — see CLAUDE.md on
// keeping infra dependency-free). Bump CACHE_VERSION whenever this file's
// caching logic changes; activate() below wipes any cache that doesn't match.
const CACHE_VERSION = 'athar-v5'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const PAGE_CACHE = `${CACHE_VERSION}-pages`
// Recitations a learner downloads. No update of this file may ever delete them.
const OFFLINE_CACHE = 'athar-offline-v1'
// The recitation files this site serves itself; every other reciter is on everyayah.com.
const OWN_RECITATIONS = '/media/lessons/quran-humeid/audio/'

// A downloaded recitation, or else the network. Nothing here writes to OFFLINE_CACHE.
async function recitation(request) {
  try {
    // An <audio> request sends no Origin, so a stored `Vary: Origin` must not hide the file.
    const stored = await caches.match(request.url, { cacheName: OFFLINE_CACHE, ignoreVary: true })
    if (stored?.status === 200) {
      const range = request.headers.get('range')
      return range ? await partOf(stored, range) : stored
    }
  } catch {
    // A broken store must never stop online playback.
  }
  return fetch(request)
}

// One byte range of a stored file. Safari plays no audio without these replies.
async function partOf(stored, range) {
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range) || []
  // A range this cannot use is ignored and the whole file is sent.
  if ((!from && !to) || (from && to && Number(to) < Number(from))) return stored

  const file = await stored.blob()
  const start = from ? Number(from) : Math.max(0, file.size - Number(to))
  const end = from && to ? Math.min(Number(to), file.size - 1) : file.size - 1
  const headers = new Headers(stored.headers)
  headers.set('Accept-Ranges', 'bytes')
  if (start > end) {
    headers.set('Content-Range', `bytes */${file.size}`)
    headers.set('Content-Length', '0')
    return new Response(null, { status: 416, headers })
  }
  headers.set('Content-Range', `bytes ${start}-${end}/${file.size}`)
  headers.set('Content-Length', String(end - start + 1))
  return new Response(file.slice(start, end + 1), { status: 206, headers })
}

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => ![STATIC_CACHE, PAGE_CACHE, OFFLINE_CACHE].includes(key))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return

  const url = new URL(request.url)
  const own = url.origin === self.location.origin
  if (url.hostname === 'everyayah.com' || (own && url.pathname.startsWith(OWN_RECITATIONS))) {
    event.respondWith(recitation(request))
    return
  }
  if (!own) return
  // Never intercept the API or the recitation check: responses can carry authenticated/personalized
  // data, and caching them risks serving one user's data to the next session
  // on a shared device.
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/athar/v1/muaalem')) return

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone()
            caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        })
        .catch(
          async () => (await caches.match(request)) || (await caches.match('/')),
        ),
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response.status === 200) {
              const copy = response.clone()
              caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
            }
            return response
          }),
      ),
    )
    return
  }

  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.status === 200) {
            const copy = response.clone()
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, copy))
          }
          return response
        }),
    ),
  )
})
