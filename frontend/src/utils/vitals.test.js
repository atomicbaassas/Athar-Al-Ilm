// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { pageType, startVitals } from './vitals'

let observers

class FakeObserver {
  static supportedEntryTypes = ['largest-contentful-paint', 'layout-shift', 'event', 'first-input']
  constructor(cb) { this.cb = cb; this.queue = [] }
  observe({ type }) { observers[type] = this }
  takeRecords() { return this.queue.splice(0) }
  disconnect() { this.off = true }
}

const emit = (type, ...entries) => { const o = observers[type]; if (!o.off) o.cb({ getEntries: () => entries }) }
let visibility
const setVisibility = (state) => { visibility = state; document.dispatchEvent(new Event('visibilitychange')) }
const router = (name) => ({ isReady: () => Promise.resolve(), currentRoute: { value: { name } } })
const sent = () => JSON.parse(fetch.mock.calls[0][1].body)
const shift = (startTime, value, hadRecentInput = false) => ({ startTime, value, hadRecentInput })

async function start(name = 'lesson') {
  startVitals(router(name))
  await Promise.resolve()
}

describe('vitals', () => {
  const listeners = []

  beforeEach(() => {
    observers = {}
    visibility = 'visible'
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visibility })
    vi.stubGlobal('PerformanceObserver', FakeObserver)
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve()))
    // Each test starts its own listeners; take them off again afterwards.
    const add = document.addEventListener.bind(document)
    vi.spyOn(document, 'addEventListener').mockImplementation((type, fn, options) => {
      listeners.push([type, fn, options])
      add(type, fn, options)
    })
  })

  afterEach(() => {
    listeners.splice(0).forEach(([type, fn, options]) => document.removeEventListener(type, fn, options))
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('sends page type, device and three numbers once, with nothing that identifies anyone', async () => {
    vi.stubGlobal('localStorage', { getItem: () => 'secret' })
    await start()
    emit('largest-contentful-paint', { startTime: 900 }, { startTime: 1800.4 })
    emit('layout-shift', shift(100, 0.05))
    emit('event', { interactionId: 7, duration: 120 })
    setVisibility('hidden')
    setVisibility('visible')
    setVisibility('hidden')

    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('/api/v1/analytics/vitals/')
    expect(options).toEqual({
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json' }, body: expect.any(String),
    })
    expect(sent()).toEqual({ page: 'lesson', device: expect.stringMatching(/^(phone|desktop)$/), lcp: 1800, inp: 120, cls: 0.05 })
  })

  it('stops LCP at the first input', async () => {
    await start()
    emit('largest-contentful-paint', { startTime: 900 })
    document.dispatchEvent(new Event('keydown'))
    emit('largest-contentful-paint', { startTime: 5000 })
    setVisibility('hidden')
    expect(sent().lcp).toBe(900)
  })

  it('takes the worst layout-shift window and ignores shifts after input', async () => {
    await start()
    emit('layout-shift', shift(0, 0.1), shift(500, 0.1), shift(600, 5, true), shift(2000, 0.15))
    // A window ends at 5 seconds even without a gap.
    emit('layout-shift', shift(2900, 0.01), shift(3800, 0.01), shift(4700, 0.01), shift(5600, 0.01), shift(6500, 0.01), shift(7400, 0.3))
    setVisibility('hidden')
    expect(sent().cls).toBe(0.3)
  })

  it('takes the worst interaction, dropping one per 50', async () => {
    vi.stubGlobal('performance', { interactionCount: 60 })
    await start()
    emit('event', { interactionId: 0, duration: 999 }, { interactionId: 1, duration: 400 }, { interactionId: 2, duration: 200 })
    emit('first-input', { interactionId: 2, duration: 180 })
    setVisibility('hidden')
    expect(sent().inp).toBe(200)
  })

  it('reads entries still queued when the page is hidden', async () => {
    await start()
    observers['largest-contentful-paint'].queue.push({ startTime: 700 })
    setVisibility('hidden')
    expect(sent()).toMatchObject({ lcp: 700, inp: null, cls: 0 })
  })

  it('sends null for what the browser cannot measure, and nothing when it can measure nothing', async () => {
    vi.spyOn(FakeObserver, 'supportedEntryTypes', 'get').mockReturnValue(['largest-contentful-paint'])
    await start()
    emit('largest-contentful-paint', { startTime: 700 })
    setVisibility('hidden')
    expect(sent()).toMatchObject({ lcp: 700, inp: null, cls: null })

    fetch.mockClear()
    vi.stubGlobal('PerformanceObserver', undefined)
    visibility = 'visible'
    await start()
    setVisibility('hidden')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('stays silent when sending fails', async () => {
    fetch.mockImplementation(() => Promise.reject(new Error('offline')))
    await start()
    expect(() => setVisibility('hidden')).not.toThrow()
  })

  it('names routes by page type only', () => {
    expect(['home', 'subject', 'quran-dua', 'book', 'video', 'dashboard', 'admin-users', 'privacy', undefined].map(pageType))
      .toEqual(['home', 'learn', 'quran', 'library', 'video', 'account', 'admin', 'other', 'other'])
  })
})
