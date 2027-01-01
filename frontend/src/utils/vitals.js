// Real page speed (LCP, INP, CLS) with the browser's own PerformanceObserver. One report per
// page load, sent when the page is first hidden: page type, phone or desktop, three numbers.
import { vitalsApi } from '@/api/vitals'

const TYPES = {
  home: 'home',
  curriculum: 'learn', track: 'learn', subject: 'learn',
  lesson: 'lesson',
  quran: 'quran', 'quran-memorise': 'quran', 'quran-dua': 'quran',
  hadith: 'hadith',
  library: 'library', book: 'library',
  videos: 'video', video: 'video',
  login: 'account', register: 'account', 'forgot-password': 'account',
  'reset-password': 'account', 'verify-email': 'account', dashboard: 'account',
}

export const pageType = (name) => TYPES[name] ?? (String(name).startsWith('admin') ? 'admin' : 'other')

export function startVitals(router) {
  // A page opened in a background tab paints late for reasons that are not its speed.
  if (typeof PerformanceObserver === 'undefined' || document.visibilityState === 'hidden') return

  let page
  router.isReady().then(() => { page = pageType(router.currentRoute.value.name) }).catch(() => {})

  const observers = []
  function observe(type, each, options) {
    if (!PerformanceObserver.supportedEntryTypes?.includes(type)) return null
    const observer = new PerformanceObserver(list => list.getEntries().forEach(each))
    observer.observe({ type, buffered: true, ...options })
    observers.push([observer, each])
    return observer
  }
  const drain = ([observer, each]) => observer.takeRecords().forEach(each)

  let lcp = null
  const largest = (entry) => { lcp = entry.startTime }
  const lcpObserver = observe('largest-contentful-paint', largest)
  function stopLcp() {
    if (!lcpObserver) return
    drain([lcpObserver, largest])
    lcpObserver.disconnect()
  }
  for (const type of ['keydown', 'pointerdown']) document.addEventListener(type, stopLcp, { once: true, capture: true })

  // CLS: the largest window of shifts, closed by a 1 s gap or after 5 s.
  let cls = null
  let sum = 0
  let first = 0
  let last = 0
  if (observe('layout-shift', (entry) => {
    if (entry.hadRecentInput) return
    if (!sum || entry.startTime - last > 1000 || entry.startTime - first > 5000) {
      sum = 0
      first = entry.startTime
    }
    sum += entry.value
    last = entry.startTime
    cls = Math.max(cls, sum)
  })) cls = 0

  // INP: the slowest interaction, dropping one for every 50. `first-input` counts even
  // under 40 ms, so a fast page reports a low number instead of none.
  const interactions = new Map()
  const interaction = ({ interactionId: id, duration }) => {
    if (id) interactions.set(id, Math.max(duration, interactions.get(id) ?? 0))
  }
  observe('event', interaction, { durationThreshold: 40 })
  observe('first-input', interaction)
  function inp() {
    const slowest = [...interactions.values()].sort((a, b) => b - a)
    const skip = Math.floor((performance.interactionCount ?? slowest.length) / 50)
    return slowest[Math.min(skip, slowest.length - 1)] ?? null
  }

  let sent = false
  function send() {
    if (sent) return
    sent = true
    observers.forEach(drain)
    // Capped at the server's limits, so the slowest visits are not turned away.
    const cap = (value, limit, places = 1) => value === null ? null : Math.round(Math.min(value, limit) * places) / places
    const report = { lcp: cap(lcp, 60000), inp: cap(inp(), 60000), cls: cap(cls, 10, 10000) }
    if (!page || Object.values(report).every(v => v === null)) return
    const device = Math.min(window.screen.width, window.screen.height) < 600 ? 'phone' : 'desktop'
    vitalsApi.send({ page, device, ...report })
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send() })
}
