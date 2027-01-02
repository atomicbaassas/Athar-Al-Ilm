import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { QURAN_RECITERS, ayahAudioUrl } from '../api/quran.js'

const ORIGIN = 'https://athar.test'
const AYAH = 'https://everyayah.com/data/Alafasy_128kbps/067001.mp3'
const BYTES = Uint8Array.from({ length: 1000 }, (_, i) => i % 251)

const file = () => new Response(BYTES, { headers: { 'Content-Type': 'audio/mpeg', Vary: 'Origin' } })

/** public/sw.js run against a stand-in offline cache and network. */
function worker({ stored = {}, match, network = async () => new Response('network') } = {}) {
  const handlers = {}
  const self = {
    location: { origin: ORIGIN },
    clients: { claim: vi.fn() },
    addEventListener: (type, run) => { handlers[type] = run },
  }
  const caches = {
    match: vi.fn(match || (async (key) => stored[key.url || key]?.())),
    open: vi.fn(async () => ({ put: vi.fn() })),
    keys: async () => ['athar-v4-static', 'athar-v4-pages', 'athar-offline-v1'],
    delete: vi.fn(),
  }
  const fetch = vi.fn(network)
  new Function('self', 'caches', 'fetch', readFileSync('public/sw.js', 'utf8'))(self, caches, fetch)

  /** What a request gets: the request itself, and the reply when the worker takes it. */
  function ask(url, { range, method = 'GET', mode = 'no-cors' } = {}) {
    const request = { url: new URL(url, ORIGIN).href, method, mode, headers: new Headers(range ? { range } : {}) }
    const respondWith = vi.fn()
    handlers.fetch({ request, respondWith })
    return { request, reply: respondWith.mock.calls[0]?.[0] }
  }

  return { handlers, self, caches, fetch, ask }
}

const bytes = async (response) => new Uint8Array(await response.arrayBuffer())

it('keeps downloaded recitations when a new version takes over', async () => {
  const { handlers, self, caches } = worker()

  let done
  handlers.activate({ waitUntil: (promise) => { done = promise } })
  await done

  expect(caches.delete.mock.calls.flat()).toEqual(['athar-v4-static', 'athar-v4-pages'])
  expect(self.clients.claim).toHaveBeenCalled()
})

describe('a downloaded recitation', () => {
  it('is the stored reply when no range is asked for, without the network', async () => {
    const { ask, fetch, caches } = worker({ stored: { [AYAH]: file } })

    const reply = await ask(AYAH).reply

    expect(reply.status).toBe(200)
    expect(reply.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(await bytes(reply)).toEqual(BYTES)
    expect(fetch).not.toHaveBeenCalled()
    // The store sends Vary: Origin and an <audio> request has no Origin.
    expect(caches.match).toHaveBeenCalledWith(AYAH, { cacheName: 'athar-offline-v1', ignoreVary: true })
    expect(caches.open).not.toHaveBeenCalled()
  })

  it.each([
    ['bytes=0-1', 0, 1],
    ['bytes=500-', 500, 999],
    ['bytes=-500', 500, 999],
    ['bytes=900-5000', 900, 999],
    ['bytes=-5000', 0, 999],
    ['bytes=999-999', 999, 999],
  ])('answers %s with that part', async (range, start, end) => {
    const { ask } = worker({ stored: { [AYAH]: file } })

    const reply = await ask(AYAH, { range }).reply

    expect(reply.status).toBe(206)
    expect(reply.headers.get('Content-Range')).toBe(`bytes ${start}-${end}/1000`)
    expect(reply.headers.get('Content-Length')).toBe(String(end - start + 1))
    expect(reply.headers.get('Content-Type')).toBe('audio/mpeg')
    expect(reply.headers.get('Accept-Ranges')).toBe('bytes')
    expect(await bytes(reply)).toEqual(BYTES.slice(start, end + 1))
  })

  it.each(['bytes=1000-', 'bytes=2000-3000', 'bytes=-0'])('refuses %s with 416', async (range) => {
    const { ask } = worker({ stored: { [AYAH]: file } })

    const reply = await ask(AYAH, { range }).reply

    expect(reply.status).toBe(416)
    expect(reply.headers.get('Content-Range')).toBe('bytes */1000')
  })

  it.each(['bytes=5-2', 'bytes=-', 'bytes=0-1,4-5', 'items=0-1'])('ignores the unusable range %s', async (range) => {
    const { ask } = worker({ stored: { [AYAH]: file } })

    const reply = await ask(AYAH, { range }).reply

    expect(reply.status).toBe(200)
    expect(await bytes(reply)).toEqual(BYTES)
  })

  // A reciter added with another host or folder would silently not play offline.
  it('is found for every reciter the player offers', async () => {
    const urls = QURAN_RECITERS.flatMap((reciter) => [
      ayahAudioUrl(67, 1, reciter),
      ...(reciter.chapterAudioBase ? [`${reciter.chapterAudioBase}/067.opus`] : []),
    ]).map((url) => new URL(url, ORIGIN).href)
    const { ask, fetch } = worker({ stored: Object.fromEntries(urls.map((url) => [url, file])) })

    for (const url of urls) {
      expect((await ask(url, { range: 'bytes=0-1' }).reply)?.status, url).toBe(206)
    }
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('a recitation that is not stored', () => {
  const OWN = '/media/lessons/quran-humeid/audio/067.opus'

  it.each([AYAH, OWN])('goes to the network untouched: %s', async (url) => {
    const partial = new Response('ab', { status: 206 })
    const { ask, fetch, caches } = worker({ network: async () => partial })

    const { request, reply } = ask(url, { range: 'bytes=0-1' })

    expect(await reply).toBe(partial)
    expect(fetch.mock.calls).toEqual([[request]])
    expect(caches.open).not.toHaveBeenCalled()
  })

  it.each([
    ['the cache cannot be read', async () => { throw new Error('broken store') }],
    ['the stored file cannot be read', async () => ({ status: 200, headers: new Headers(), blob: async () => { throw new Error('gone') } })],
    ['the stored reply is not a whole file', async () => new Response('ab', { status: 206 })],
  ])('still plays online when %s', async (_, match) => {
    const { ask, fetch } = worker({ match })

    const { request, reply } = ask(AYAH, { range: 'bytes=0-1' })

    expect(await (await reply).text()).toBe('network')
    expect(fetch.mock.calls).toEqual([[request]])
  })

  it('fails like any request with no connection', async () => {
    const { ask } = worker({ network: async () => { throw new TypeError('offline') } })

    await expect(ask(AYAH).reply).rejects.toThrow('offline')
  })
})

describe('everything else', () => {
  it.each([
    ['/api/v1/me'],
    ['/athar/v1/muaalem/correct-recitation'],
    ['https://fonts.gstatic.com/s/font.woff2'],
    ['https://download.quranicaudio.com/qdc/067.mp3'],
    [AYAH, { method: 'HEAD' }],
  ])('is left to the browser: %s', (url, init) => {
    const { ask, caches } = worker()

    expect(ask(url, init).reply).toBeUndefined()
    expect(caches.match).not.toHaveBeenCalled()
  })
})
