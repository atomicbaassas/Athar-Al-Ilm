// Hand-rolled service worker (no Workbox/vite-plugin-pwa — see CLAUDE.md on
// keeping infra dependency-free). Bump CACHE_VERSION whenever this file's
// caching logic changes; activate() below wipes any cache that doesn't match.
const CACHE_VERSION = 'athar-v6'
const STATIC_CACHE = `${CACHE_VERSION}-static`
const PAGE_CACHE = `${CACHE_VERSION}-pages`
// Recitations a learner downloads. No update of this file may ever delete them.
const OFFLINE_CACHE = 'athar-offline-v1'
// The recitation files this site serves itself; every other reciter is on everyayah.com.
const OWN_RECITATIONS = '/media/lessons/quran-humeid/audio/'
// Set by the page when the site offers downloads (utils/offlineSwitch.js), as /sw.js?downloads.
const DOWNLOADS = new URLSearchParams(self.location.search).has('downloads')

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

// What a page gets with no connection.
async function offlineAnswer(request, path) {
  // The dashboard needs the account: with downloads on, its stored page would lead nowhere.
  if (!(DOWNLOADS && path === '/dashboard')) {
    const stored = await caches.match(request)
    if (stored) return stored
  }
  if (DOWNLOADS && (path === '/quran' || path.startsWith('/quran/'))) {
    // The Quran page a download stored has all its files; another copy may not.
    const reader = (await caches.match('/quran', { cacheName: OFFLINE_CACHE, ignoreVary: true }).catch(() => undefined))
      || (await caches.match('/quran', { ignoreSearch: true, ignoreVary: true }))
    if (reader) return reader
  }
  // Without downloads the home page stands in, and starts the app at the address asked for.
  return (!DOWNLOADS && (await caches.match('/'))) || plainPage()
}

// A page that needs nothing else. The worker cannot know the reader's language, so it says all three.
function plainPage() {
  const sections = [
    ['en', 'ltr', 'You are offline', 'This page needs a connection.', 'Open your downloads'],
    ['ar', 'rtl', 'أنت غير متصل بالإنترنت', 'تحتاج هذه الصفحة إلى اتصال.', 'افتح تنزيلاتك'],
    ['sw', 'ltr', 'Hauko mtandaoni', 'Ukurasa huu unahitaji mtandao.', 'Fungua vipakuliwa vyako'],
  ].map(([lang, dir, title, text, open]) => `<section lang="${lang}" dir="${dir}"><h1>${title}</h1><p>${text}</p>${
    DOWNLOADS ? `<p><a href="/quran/downloads">${open}</a></p>` : ''
  }</section>`)
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Athar Al 'Ilm</title>
<style>:root{color-scheme:light dark}body{font:17px/1.5 system-ui,sans-serif;max-width:32rem;margin:0 auto;padding:24px 20px;text-align:center}h1{font-size:1.4rem;margin-bottom:0}a{display:inline-block;min-height:44px;line-height:44px}</style>
<main>${sections.join('')}</main>`
  return new Response(html, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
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
  // A download reads the newest page and file list, never a stored copy.
  if (request.cache === 'no-store') return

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
        .catch(() => offlineAnswer(request, url.pathname)),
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
