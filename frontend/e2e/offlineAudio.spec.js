import { expect, test } from '@playwright/test'

test.use({ serviceWorkers: 'allow' })
// Linux WebKit, used in CI, is not Safari and its media loading is unproven here.
test.skip(({ browserName }) => browserName === 'webkit' && process.platform !== 'darwin', 'WebKit is checked on a Mac')

// The preview server proxies /media to a dead address: only the offline cache can answer.
const FILE = '/media/lessons/quran-humeid/audio/067.opus'

test('a stored recitation plays and seeks from the service worker', async ({ page }) => {
  // A page without the app, so that only the worker and this file are involved.
  await page.goto('/robots.txt')
  const result = await page.evaluate(async (url) => {
    await navigator.serviceWorker.register('/sw.js')
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
    }

    // Thirty seconds of silence, 8 kHz 8-bit mono.
    const size = 30 * 8000
    const wav = new Uint8Array(44 + size).fill(128)
    const head = new DataView(wav.buffer)
    const word = (at, text) => [...text].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)))
    word(0, 'RIFF'); head.setUint32(4, 36 + size, true); word(8, 'WAVEfmt ')
    head.setUint32(16, 16, true); head.setUint16(20, 1, true); head.setUint16(22, 1, true)
    head.setUint32(24, 8000, true); head.setUint32(28, 8000, true)
    head.setUint16(32, 1, true); head.setUint16(34, 8, true); word(36, 'data'); head.setUint32(40, size, true)
    const cache = await caches.open('athar-offline-v1')
    await cache.put(url, new Response(wav, { headers: { 'Content-Type': 'audio/wav' } }))

    const part = await fetch(url, { headers: { range: 'bytes=0-1' } })

    const audio = new Audio(url)
    audio.muted = true
    const once = (name) => new Promise((done, fail) => {
      audio.addEventListener(name, done, { once: true })
      audio.addEventListener('error', () => fail(new Error(`media error ${audio.error.code}`)), { once: true })
    })
    await once('loadedmetadata')
    await audio.play()
    const seeked = once('seeked')
    audio.currentTime = 20
    await seeked
    await once('timeupdate')
    return { status: part.status, range: part.headers.get('content-range'), duration: audio.duration, at: audio.currentTime }
  }, FILE)

  expect(result).toMatchObject({ status: 206, range: 'bytes 0-1/240044', duration: 30 })
  expect(result.at).toBeGreaterThanOrEqual(20)
})
