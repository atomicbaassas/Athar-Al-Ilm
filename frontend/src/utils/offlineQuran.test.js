import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { QURAN_EDITIONS, ayahAudioUrl, quranApi } from '../api/quran.js'

const ORIGIN = 'https://athar.test'
const ALAFASY = 'Alafasy_128kbps'
const HUSARY = 'Husary_128kbps'
const NO_TIMINGS = 'Ghamadi_40kbps'
const HUMEID = 'Abdullah_Humeid'
const AYAT = { 1: 7, 67: 30, 112: 4 }

const absolute = (url) => new URL(url, ORIGIN).href

/** Just enough of Cache Storage. `room` is how many more files fit in the offline cache. */
function memoryCaches() {
  const files = new Map()
  /** The service worker's own caches: name to the URLs it copied. */
  const others = new Map()
  const store = {
    files,
    others,
    room: Infinity,
    keys: async () => ['athar-offline-v1', ...others.keys()],
    async open(name) {
      if (name !== 'athar-offline-v1') return { delete: async (url) => others.get(name).delete(String(url)) }
      return {
        match: async (url) => {
          const hit = files.get(String(url))
          return hit && new Response(hit.body, { headers: hit.headers })
        },
        put: async (url, res) => {
          const body = await res.arrayBuffer()
          if (store.room < 1) throw new DOMException('no room', 'QuotaExceededError')
          store.room -= 1
          files.set(String(url), { body, headers: [...res.headers] })
        },
        delete: async (url) => files.delete(String(url)),
        keys: async () => [...files.keys()].map((url) => ({ url })),
      }
    },
  }
  return store
}

/** Just enough of IndexedDB: one object store keyed by `id`. */
function memoryIndexedDB() {
  const rows = new Map()
  let made = false
  const later = (run) => setTimeout(run, 0)
  const objectStore = (tx) => {
    const request = (run) => {
      const req = {}
      later(() => {
        req.result = structuredClone(run())
        tx.oncomplete?.()
      })
      return req
    }
    return {
      get: (id) => request(() => rows.get(id)),
      getAll: () => request(() => [...rows.values()]),
      put: (row) => {
        const copy = structuredClone(row)
        return request(() => { rows.set(copy.id, copy) })
      },
      delete: (id) => request(() => { rows.delete(id) }),
    }
  }
  return {
    open() {
      const req = {}
      later(() => {
        req.result = {
          createObjectStore: () => { made = true },
          transaction: () => {
            const tx = { objectStore: () => objectStore(tx) }
            return tx
          },
          close: () => {},
        }
        if (!made) req.onupgradeneeded?.()
        req.onsuccess?.()
      })
      return req
    },
  }
}

/** The app's own files, as the build lists them. */
let shell
const appUrls = () => [...shell.files, '/quran'].map(absolute)

const sizeOfAyah = (verse) => verse * 10
const json = (data) => new Response(JSON.stringify({ data }), { headers: { 'content-type': 'application/json' } })

/** What the gateway and the reciters' hosts answer. No religious text: `x` stands for the Arabic. */
function answer(url, method) {
  const { pathname } = new URL(url)
  if (pathname === '/offline-shell.json') return new Response(JSON.stringify(shell), { headers: { 'content-type': 'application/json' } })
  if (pathname === '/quran') return new Response('<html>', { headers: { 'content-type': 'text/html' } })
  if (pathname.endsWith('/quranapi/info')) {
    return json({
      chapters: Object.entries(AYAT).map(([n, count]) => ({
        chapter: Number(n),
        verses: Array.from({ length: count }, (_, i) => ({ verse: i + 1 })),
      })),
    })
  }
  const edition = pathname.match(/\/(?:editions\/[^/]+|quran-text\/v1)\/(\d+)(\.json)?$/)
  if (edition) {
    const chapter = Number(edition[1])
    const lines = { chapter: Array.from({ length: AYAT[chapter] }, (_, i) => ({ chapter, verse: i + 1, text: 'x'.repeat(i + 1) })) }
    // The site's own file has no gateway envelope.
    return edition[2] ? new Response(JSON.stringify(lines), { headers: { 'content-type': 'application/json' } }) : json(lines)
  }
  if (pathname.includes('/chapter_recitations/') || pathname.includes('/quran-timings/')) return json({})
  const mp3 = pathname.match(/\/\d{3}(\d{3})\.mp3$/)
  const size = mp3 ? sizeOfAyah(Number(mp3[1])) : 5000
  return new Response(method === 'HEAD' ? null : new Uint8Array(size), {
    headers: { 'content-type': mp3 ? 'audio/mpeg' : 'audio/ogg', 'content-length': String(size) },
  })
}

let store, persist, requests, respond, busiest, offline

beforeEach(async () => {
  store = memoryCaches()
  requests = []
  busiest = 0
  shell = { bytes: 0, files: [] }
  respond = answer
  let busy = 0
  persist = vi.fn(async () => true)
  vi.stubGlobal('location', { origin: ORIGIN })
  vi.stubGlobal('caches', store)
  vi.stubGlobal('indexedDB', memoryIndexedDB())
  vi.stubGlobal('navigator', { storage: { persist } })
  vi.stubGlobal('fetch', vi.fn(async (input, { method = 'GET', signal } = {}) => {
    const url = absolute(input)
    const audio = url.includes('everyayah.com')
    requests.push({ url, method })
    if (audio) busiest = Math.max(busiest, ++busy)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1))
      if (signal?.aborted) throw new DOMException('aborted', 'AbortError')
      return await respond(url, method)
    } finally {
      if (audio) busy -= 1
    }
  }))
  vi.resetModules()
  offline = await import('./offlineQuran.js')
})

afterEach(() => vi.unstubAllGlobals())

const ikhlas = (extra) => ({ surah: 112, reciter: ALAFASY, translation: 'en', ...extra })
const mp3s = (surah = 112, reciter = ALAFASY) =>
  Array.from({ length: AYAT[surah] }, (_, i) => ayahAudioUrl(surah, i + 1, reciter))
const asked = (part) => requests.filter((r) => r.url.includes(part))
const text = (surah, lang) => absolute(lang === 'ar'
  ? `/quran-text/v1/${surah}.json`
  : `/athar/v1/quranapi/editions/${QURAN_EDITIONS[lang].id}/${surah}`)

describe('downloading a surah', () => {
  it('stores every ayah and the text, under the exact URLs the page asks for', async () => {
    const done = await offline.downloadSurah(ikhlas())

    const bytes = [...store.files.values()].reduce((sum, file) => sum + file.body.byteLength, 0)
    expect(done).toEqual({
      surah: 112, reciter: ALAFASY, translations: ['en'], ayahCount: 4, stored: 9, total: 9, bytes, state: 'ready',
    })
    const stored = new Set(store.files.keys())
    // Ask for the same things the way the page does; each one must already be there.
    requests = []
    await quranApi.getInfo()
    await quranApi.getChapter(QURAN_EDITIONS.ar.id, 112)
    await quranApi.getChapter(QURAN_EDITIONS.en.id, 112)
    await quranApi.getChapterTiming(112, 7)
    for (const url of [...requests.map((r) => r.url), ...mp3s(), ...appUrls()]) expect(stored).toContain(url)
    expect(stored.size).toBe(9)
    for (const file of store.files.values()) {
      const headers = Object.fromEntries(file.headers)
      expect(headers['content-type']).toBeTruthy()
      expect(Number(headers['content-length'])).toBe(file.body.byteLength)
    }
  })

  it('stores the one chapter file and its timings for a reciter hosted on this site', async () => {
    await offline.downloadSurah(ikhlas({ reciter: HUMEID, translation: 'none' }))

    const stored = [...store.files.keys()]
    requests = []
    const { audioUrl } = await quranApi.getChapterTiming(112, HUMEID)
    expect(stored).toContain(absolute(audioUrl))
    expect(stored).toContain(requests[0].url)
    expect(stored.filter((url) => url.endsWith('.mp3'))).toEqual([])
    expect(stored).toHaveLength(5)
  })

  it('stores no timings when the reciter has none', async () => {
    await offline.downloadSurah(ikhlas({ reciter: NO_TIMINGS }))
    expect(asked('chapter_recitations')).toEqual([])
    expect(store.files.size).toBe(8)
  })

  it('reports progress up to the last file', async () => {
    const seen = []
    await offline.downloadSurah(ikhlas({ onProgress: (p) => seen.push(p) }))

    expect(seen.at(-1)).toMatchObject({ stored: 9, total: 9, fraction: 1 })
    const fractions = seen.map((p) => p.fraction)
    expect(fractions).toEqual([...fractions].sort((a, b) => a - b))
    expect(fractions.some((f) => f > 0 && f < 1)).toBe(true)
  })

  it('asks for at most three files at once, even for two surahs together', async () => {
    await Promise.all([
      offline.downloadSurah(ikhlas({ surah: 67 })),
      offline.downloadSurah(ikhlas({ surah: 1 })),
    ])
    expect(busiest).toBe(3)
  })

  it('shares one download between two calls for the same surah and reciter', async () => {
    const second = []
    const [a, b] = await Promise.all([
      offline.downloadSurah(ikhlas()),
      offline.downloadSurah(ikhlas({ onProgress: (p) => second.push(p) })),
    ])

    expect(a).toEqual(b)
    expect(requests).toHaveLength(new Set(requests.map((r) => r.url)).size)
    expect(second.at(-1)).toMatchObject({ stored: 9 })
  })

  it('also stores the translation a second caller wants', async () => {
    await Promise.all([
      offline.downloadSurah(ikhlas()),
      offline.downloadSurah(ikhlas({ translation: 'sw' })),
    ])

    expect(store.files.has(text(112, 'en'))).toBe(true)
    expect(store.files.has(text(112, 'sw'))).toBe(true)
    expect(asked('.mp3')).toHaveLength(4)
    expect(await offline.getDownload(ikhlas())).toMatchObject({ translations: ['en', 'sw'], state: 'ready' })
  })

  it('asks for persistent storage at the first download only', async () => {
    await offline.downloadSurah(ikhlas())
    await offline.downloadSurah(ikhlas({ surah: 1 }))
    expect(persist).toHaveBeenCalledTimes(1)
  })
})

describe('when a download stops', () => {
  it('keeps what is stored when storage is full, and says so', async () => {
    store.room = 5

    await expect(offline.downloadSurah(ikhlas({ surah: 67 }))).rejects.toMatchObject({ code: 'full' })

    expect(store.files.size).toBe(5)
    expect(await offline.getDownload(ikhlas({ surah: 67 }))).toMatchObject({ stored: 5, total: 35, state: 'partial' })
    expect(asked('.mp3').length).toBeLessThan(10)
  })

  it('resumes from the missing files without repeating stored ones', async () => {
    store.room = 5
    await offline.downloadSurah(ikhlas()).catch(() => {})
    const had = [...store.files.keys()]
    store.room = Infinity
    requests = []

    await expect(offline.downloadSurah(ikhlas())).resolves.toMatchObject({ state: 'ready' })

    // The list of the app's files is read each time; it is not one of the surah's.
    const fetched = requests.filter((r) => !r.url.endsWith('offline-shell.json'))
    expect(fetched).toHaveLength(9 - had.length)
    for (const { url } of fetched) expect(had).not.toContain(url)
  })

  it('can be cancelled, keeping what is stored, and resumed', async () => {
    const stop = new AbortController()
    const run = offline.downloadSurah(ikhlas({
      surah: 67,
      signal: stop.signal,
      onProgress: (p) => { if (p.stored === 10) stop.abort() },
    }))

    await expect(run).rejects.toMatchObject({ code: 'cancelled' })
    const partly = await offline.getDownload(ikhlas({ surah: 67 }))
    expect(partly.state).toBe('partial')
    expect(partly.stored).toBeGreaterThanOrEqual(10)
    expect(partly.stored).toBeLessThan(35)
    await expect(offline.downloadSurah(ikhlas({ surah: 67 }))).resolves.toMatchObject({ state: 'ready' })
  })

  it('cancels the shared download whichever caller asks', async () => {
    const stop = new AbortController()
    const first = offline.downloadSurah(ikhlas({ surah: 67 }))
    const second = offline.downloadSurah(ikhlas({
      surah: 67, signal: stop.signal, onProgress: () => stop.abort(),
    }))

    await expect(first).rejects.toMatchObject({ code: 'cancelled' })
    await expect(second).rejects.toMatchObject({ code: 'cancelled' })
  })

  it('does not start when already cancelled', async () => {
    await expect(offline.downloadSurah(ikhlas({ signal: AbortSignal.abort() }))).rejects.toMatchObject({ code: 'cancelled' })
    expect(requests).toEqual([])
  })

  it('says offline when the network is gone', async () => {
    respond = () => { throw new TypeError('Failed to fetch') }
    await expect(offline.downloadSurah(ikhlas())).rejects.toMatchObject({ code: 'offline' })
    expect(await offline.listDownloads()).toEqual([])
  })

  it.each([
    ['not found', () => new Response('no', { status: 404 })],
    ['a part of the file', () => new Response('ab', { status: 206 })],
    ['a web page', () => new Response('<html>', { headers: { 'content-type': 'text/html' } })],
  ])('stores nothing for a reply that is %s, and says the source failed', async (_, reply) => {
    respond = (url, method) => (url.endsWith('112002.mp3') ? reply() : answer(url, method))

    await expect(offline.downloadSurah(ikhlas())).rejects.toMatchObject({ code: 'source' })

    expect(store.files.has(ayahAudioUrl(112, 2, ALAFASY))).toBe(false)
    expect((await offline.getDownload(ikhlas())).state).toBe('partial')
  })

  it('is never ready once the browser has removed a file', async () => {
    await offline.downloadSurah(ikhlas())
    store.files.delete(ayahAudioUrl(112, 3, ALAFASY))

    expect(await offline.listDownloads()).toMatchObject([{ stored: 8, total: 9, state: 'partial' }])
  })

  it('shows a running download as downloading', async () => {
    let seen
    await offline.downloadSurah(ikhlas({
      onProgress: () => { seen ??= offline.getDownload(ikhlas()) },
    }))
    expect((await seen).state).toBe('downloading')
  })
})

describe('what the Quran page needs to open with no connection', () => {
  const JS = absolute('/assets/app-1.js')
  beforeEach(() => { shell = { bytes: 700, files: ['/assets/app-1.js', '/assets/QuranView-1.css'] } })

  it('is stored with the surah, the page last', async () => {
    const order = []
    await offline.downloadSurah(ikhlas({ onProgress: () => order.push([...store.files.keys()]) }))

    for (const url of appUrls()) expect(store.files.has(url)).toBe(true)
    const withPage = order.find((urls) => urls.includes(absolute('/quran')))
    for (const url of appUrls()) expect(withPage).toContain(url)
    expect(withPage).toHaveLength(9 + shell.files.length)
  })

  it('keeps a download partial until the page is there', async () => {
    respond = (url, method) => (url === absolute('/quran') ? new Response('no', { status: 503 }) : answer(url, method))

    await expect(offline.downloadSurah(ikhlas())).rejects.toMatchObject({ code: 'source' })

    expect(await offline.getDownload(ikhlas())).toMatchObject({ stored: 10, total: 11, state: 'partial' })
  })

  it('follows a new version of the site, and drops the old files', async () => {
    await offline.downloadSurah(ikhlas())
    shell = { bytes: 700, files: ['/assets/app-2.js', '/assets/QuranView-1.css'] }
    requests = []

    await offline.downloadSurah(ikhlas())

    expect(store.files.has(absolute('/assets/app-2.js'))).toBe(true)
    expect(store.files.has(JS)).toBe(false)
    expect(asked('/quran').map((r) => r.url)).toContain(absolute('/quran'))
    expect(asked('.mp3')).toEqual([])
  })

  it('leaves the old files in place when the new version does not arrive', async () => {
    await offline.downloadSurah(ikhlas())
    shell = { bytes: 700, files: ['/assets/app-2.js'] }
    respond = (url, method) => (url.endsWith('app-2.js') ? new Response('no', { status: 404 }) : answer(url, method))

    await offline.downloadSurah(ikhlas()).catch(() => {})

    expect(store.files.has(JS)).toBe(true)
    await offline.removeDownload(ikhlas())
    expect(store.files.size).toBe(0)
  })

  it('adds its size to the first download only', async () => {
    expect(await offline.appSize()).toBe(700)
    await offline.downloadSurah(ikhlas())
    expect(await offline.appSize()).toBe(0)
  })

  it('frees the copies the service worker made of the surah, and leaves the app its own', async () => {
    await offline.downloadSurah(ikhlas())
    await offline.downloadSurah(ikhlas({ reciter: HUSARY }))
    const copies = () => new Set([text(112, 'ar'), text(112, 'en'), absolute('/athar/v1/quranapi/info'), JS])
    store.others.set('athar-v6-static', copies())

    await offline.removeDownload(ikhlas())
    expect(store.others.get('athar-v6-static')).toEqual(copies())

    await offline.removeDownload(ikhlas({ reciter: HUSARY }))
    expect([...store.others.get('athar-v6-static')]).toEqual([JS])
    expect(store.files.size).toBe(0)
  })
})

describe('listing and removing', () => {
  it('counts a shared file once, so the sizes add up to the space used', async () => {
    await offline.downloadSurah(ikhlas())
    await offline.downloadSurah(ikhlas({ reciter: HUSARY }))

    const list = await offline.listDownloads()

    const used = [...store.files.values()].reduce((sum, file) => sum + file.body.byteLength, 0)
    expect(list.map((d) => d.reciter)).toEqual([ALAFASY, HUSARY])
    expect(list[0].bytes + list[1].bytes).toBe(used)
  })

  it('keeps the files another download needs', async () => {
    await offline.downloadSurah(ikhlas())
    await offline.downloadSurah(ikhlas({ reciter: HUSARY }))

    await offline.removeDownload(ikhlas())

    expect(mp3s().filter((url) => store.files.has(url))).toEqual([])
    expect(store.files.has(text(112, 'ar'))).toBe(true)
    expect(await offline.listDownloads()).toMatchObject([{ reciter: HUSARY, state: 'ready' }])
    await offline.removeDownload(ikhlas({ reciter: HUSARY }))
    expect(store.files.size).toBe(0)
    expect(await offline.listDownloads()).toEqual([])
  })

  it('keeps the shared files of a download that is still running', async () => {
    await offline.downloadSurah(ikhlas())
    let removed
    const other = offline.downloadSurah(ikhlas({
      surah: 67, onProgress: () => { removed ??= offline.removeDownload(ikhlas()) },
    }))

    await expect(other).resolves.toMatchObject({ state: 'ready' })
    await removed
    expect(await offline.listDownloads()).toMatchObject([{ surah: 67, state: 'ready' }])
  })

  it('stops a running download when it is removed', async () => {
    let removed
    const run = offline.downloadSurah(ikhlas({
      surah: 67, onProgress: () => { removed ??= offline.removeDownload(ikhlas({ surah: 67 })) },
    }))

    await expect(run).rejects.toMatchObject({ code: 'cancelled' })
    await removed
    expect(store.files.size).toBe(0)
    expect(await offline.getDownload(ikhlas({ surah: 67 }))).toBe(null)
  })
})

describe('the size before a download', () => {
  it('samples five ayat and scales by the length of the Arabic', async () => {
    const bytes = await offline.estimateSize({ surah: 67, reciter: ALAFASY })

    // Every stand-in file is ten bytes a letter, so the scaled sample is exact.
    expect(bytes).toBe(10 * (30 * 31) / 2)
    expect(requests.filter((r) => r.method === 'HEAD')).toHaveLength(5)
    expect(requests.filter((r) => r.method === 'GET' && r.url.endsWith('.mp3'))).toEqual([])
  })

  it('reads the one chapter file', async () => {
    expect(await offline.estimateSize({ surah: 67, reciter: HUMEID })).toBe(5000)
    expect(requests).toMatchObject([{ method: 'HEAD' }])
  })

  it('says the source failed when the reply is not a surah', async () => {
    respond = () => json({})
    await expect(offline.estimateSize({ surah: 67, reciter: ALAFASY })).rejects.toMatchObject({ code: 'source' })
  })

  it('says offline when the network is gone', async () => {
    respond = () => { throw new TypeError('Failed to fetch') }
    await expect(offline.estimateSize({ surah: 67, reciter: ALAFASY })).rejects.toMatchObject({ code: 'offline' })
  })
})

describe('a browser that cannot keep downloads', () => {
  it.each([
    ['no Cache Storage', () => vi.stubGlobal('caches', undefined)],
    ['no IndexedDB', () => vi.stubGlobal('indexedDB', undefined)],
    ['a private window that refuses', () => { store.open = async () => { throw new DOMException('insecure', 'SecurityError') } }],
  ])('answers clearly with %s', async (_, break_) => {
    break_()

    expect(await offline.isOfflineSupported()).toBe(false)
    await expect(offline.downloadSurah(ikhlas())).rejects.toMatchObject({ code: 'unsupported' })
    expect(await offline.listDownloads()).toEqual([])
    expect(await offline.getDownload(ikhlas())).toBe(null)
    await expect(offline.removeDownload(ikhlas())).resolves.toBeUndefined()
    expect(requests).toEqual([])
  })

  it('is supported otherwise', async () => {
    expect(await offline.isOfflineSupported()).toBe(true)
  })
})
