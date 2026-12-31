/**
 * Local prayer-time UX (not a religious source API — C-SRC unchanged).
 *
 * Approach mirrors muslimtify / libmuslim: compute times on-device from
 * lat/lon + a named calculation method. We use the MIT `adhan` package
 * (batoulapps lineage, also cited in muslimtify method docs) instead of
 * vendoring GPL-3 muslimtify C sources.
 */
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { CalculationMethod, Coordinates, PrayerTimes } from 'adhan'

const isClient = typeof window !== 'undefined'
const STORAGE_KEY = 'athar-prayer-location'
const GEO_TIMEOUT_MS = 8000

/** Default: Dar es Salaam — never blocks the hero if geolocation is denied. */
export const FALLBACK_CITY = {
  id: 'dar',
  nameKey: 'home.prayer.cityDar',
  latitude: -6.7924,
  longitude: 39.2083,
  timezone: 'Africa/Dar_es_Salaam',
}

export const CITY_OPTIONS = [
  FALLBACK_CITY,
  { id: 'dodoma', nameKey: 'home.prayer.cityDodoma', latitude: -6.1630, longitude: 35.7516, timezone: 'Africa/Dar_es_Salaam' },
  { id: 'arusha', nameKey: 'home.prayer.cityArusha', latitude: -3.3869, longitude: 36.6830, timezone: 'Africa/Dar_es_Salaam' },
  { id: 'zanzibar', nameKey: 'home.prayer.cityZanzibar', latitude: -6.1659, longitude: 39.2026, timezone: 'Africa/Dar_es_Salaam' },
  { id: 'nairobi', nameKey: 'home.prayer.cityNairobi', latitude: -1.2921, longitude: 36.8219, timezone: 'Africa/Nairobi' },
]

const PRAYER_ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

function egyptianParams() {
  // Same family as muslimtify's `egypt` method (Egyptian General Authority).
  return CalculationMethod.Egyptian()
}

/** Haversine km — pick nearest preset city label when geo is close enough. */
function distanceKm(aLat, aLon, bLat, bLon) {
  const toRad = (d) => (d * Math.PI) / 180
  const R = 6371
  const dLat = toRad(bLat - aLat)
  const dLon = toRad(bLon - aLon)
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

function nearestCity(lat, lon, maxKm = 80) {
  let best = null
  let bestKm = Infinity
  for (const city of CITY_OPTIONS) {
    const km = distanceKm(lat, lon, city.latitude, city.longitude)
    if (km < bestKm) {
      bestKm = km
      best = city
    }
  }
  return bestKm <= maxKm ? best : null
}

export function nearestCityLabelKey(lat, lon, maxKm = 80) {
  return nearestCity(lat, lon, maxKm)?.nameKey ?? 'home.prayer.nearYou'
}

/** The location's own IANA zone, else the nearest preset's; undefined = device zone. */
export function storedTimezone({ latitude, longitude, timezone }) {
  if (timezone) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: timezone })
      return timezone
    } catch {
      /* unknown zone name */
    }
  }
  return nearestCity(latitude, longitude)?.timezone
}

/** adhan reads a Date's local y/m/d, so hand it the calendar date in the city. */
function cityDay(now, timeZone, addDays = 0) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(now)
  const get = (type) => Number(parts.find((p) => p.type === type).value)
  return new Date(get('year'), get('month') - 1, get('day') + addDays, 12)
}

function dayKey(date) {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

function loadStoredLocation() {
  if (!isClient) return null
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      typeof parsed?.latitude === 'number' &&
      typeof parsed?.longitude === 'number' &&
      Number.isFinite(parsed.latitude) &&
      Number.isFinite(parsed.longitude)
    ) {
      return parsed
    }
  } catch {
    /* ignore */
  }
  return null
}

function persistLocation(payload) {
  if (!isClient) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    /* ignore */
  }
}

function formatRemaining(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  const s = totalSec % 60
  const pad = (n) => String(n).padStart(2, '0')
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`
  return `${pad(m)}:${pad(s)}`
}

/** Device locale + hour cycle (ignore app UI language), in the city's timezone. */
export function formatClock(date, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone,
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

/** formatClock without the AM/PM mark, which is returned apart for screen readers. */
export function formatClockParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat(undefined, { timeZone, hour: 'numeric', minute: '2-digit' }).formatToParts(date)
  return {
    time: parts.filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim(),
    period: parts.find((p) => p.type === 'dayPeriod')?.value || '',
  }
}

/**
 * Resolve next prayer time, rolling to tomorrow's fajr after isha.
 */
export function resolveSchedule(latitude, longitude, now, timeZone) {
  const coords = new Coordinates(latitude, longitude)
  const params = egyptianParams()
  const today = new PrayerTimes(coords, cityDay(now, timeZone), params)

  const slots = PRAYER_ORDER.map((id) => ({
    id,
    at: today[id],
  }))

  // adhan's currentPrayer/nextPrayer default to wall-clock Date(); pass `now`.
  let currentId = today.currentPrayer(now)
  if (currentId === 'sunrise' || currentId === 'none') currentId = null

  let nextId = today.nextPrayer(now)
  // We only surface the five salah; skip sunrise as a "next" target.
  if (nextId === 'sunrise') nextId = 'dhuhr'
  let nextAt = nextId && nextId !== 'none' ? today.timeForPrayer(nextId) : null

  if (!nextAt || nextAt.getTime() <= now.getTime()) {
    const tomorrow = new PrayerTimes(coords, cityDay(now, timeZone, 1), params)
    nextId = 'fajr'
    nextAt = tomorrow.fajr
  }

  return { slots, currentId, nextId, nextAt }
}

export function usePrayerTimes() {
  const now = ref(isClient ? new Date() : new Date(0))
  const latitude = ref(FALLBACK_CITY.latitude)
  const longitude = ref(FALLBACK_CITY.longitude)
  const timezone = ref(FALLBACK_CITY.timezone)
  // False during prerender and first hydration: build-time clock values would be wrong.
  const ready = ref(false)
  const cityId = ref(FALLBACK_CITY.id)
  const locationSource = ref('fallback') // 'geo' | 'city' | 'fallback' | 'stored'
  const locationLabelKey = ref(FALLBACK_CITY.nameKey)
  const geoStatus = ref('idle') // idle | prompting | granted | denied | unavailable
  const showCityPicker = ref(false)

  let tickTimer = null
  let dayWatchKey = dayKey(now.value)

  const schedule = computed(() =>
    resolveSchedule(latitude.value, longitude.value, now.value, timezone.value),
  )

  const countdownMs = computed(() => {
    const target = schedule.value.nextAt
    if (!target) return 0
    return Math.max(0, target.getTime() - now.value.getTime())
  })

  const countdownLabel = computed(() => formatRemaining(countdownMs.value))

  const prayerRows = computed(() =>
    schedule.value.slots.map((slot) => ({
      id: slot.id,
      at: slot.at,
      isCurrent: schedule.value.currentId === slot.id,
      isNext: schedule.value.nextId === slot.id,
    })),
  )

  function applyCoords({ lat, lon, source, labelKey, id, tz }) {
    latitude.value = lat
    longitude.value = lon
    timezone.value = storedTimezone({ latitude: lat, longitude: lon, timezone: tz })
    locationSource.value = source
    if (labelKey) locationLabelKey.value = labelKey
    if (id) cityId.value = id
    persistLocation({
      latitude: lat,
      longitude: lon,
      source,
      labelKey: locationLabelKey.value,
      cityId: cityId.value,
      timezone: timezone.value,
    })
  }

  function selectCity(city) {
    applyCoords({
      lat: city.latitude,
      lon: city.longitude,
      source: 'city',
      labelKey: city.nameKey,
      id: city.id,
      tz: city.timezone,
    })
    showCityPicker.value = false
    geoStatus.value = 'denied'
  }

  // quiet: on load, when nobody asked, a failed lookup must not open the city list.
  async function requestIpLocation({ quiet = false } = {}) {
    if (!isClient) {
      geoStatus.value = 'unavailable'
      showCityPicker.value = true
      return
    }
    geoStatus.value = 'fetching'
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), GEO_TIMEOUT_MS)
    let data = null
    try {
      data = await fetch('https://ipapi.co/json/', { signal: controller.signal }).then(async (r) => {
        if (!r.ok) throw new Error('bad response')
        return r.json()
      })
    } catch {
      /* ip lookup unavailable — keep fallback city */
    } finally {
      clearTimeout(timer)
    }
    if (!data) {
      geoStatus.value = 'failed'
      if (!quiet) showCityPicker.value = true
      return
    }
    const lat = Number(data.latitude)
    const lon = Number(data.longitude)
    const city = data.city || ''
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      geoStatus.value = 'failed'
      if (!quiet) showCityPicker.value = true
      return
    }
    applyCoords({
      lat,
      lon,
      source: 'ip',
      labelKey: city ? nearestCityLabelKey(lat, lon) : FALLBACK_CITY.nameKey,
      id: 'ip',
      tz: data.timezone,
    })
    geoStatus.value = 'resolved'
    showCityPicker.value = false
  }

  function bootstrapLocation() {
    const stored = loadStoredLocation()
    if (stored) {
      applyCoords({
        lat: stored.latitude,
        lon: stored.longitude,
        source: stored.source === 'ip' ? 'stored' : (stored.source || 'stored'),
        labelKey: stored.labelKey || FALLBACK_CITY.nameKey,
        id: stored.cityId || 'stored',
        tz: stored.timezone,
      })
      geoStatus.value = 'resolved'
      // Refresh quietly from IP, unless the visitor chose a city themselves.
      if (stored.source !== 'city') requestIpLocation({ quiet: true })
      return
    }
    // Immediate fallback so the card never waits on a location lookup.
    applyCoords({
      lat: FALLBACK_CITY.latitude,
      lon: FALLBACK_CITY.longitude,
      source: 'fallback',
      labelKey: FALLBACK_CITY.nameKey,
      id: FALLBACK_CITY.id,
      tz: FALLBACK_CITY.timezone,
    })
    requestIpLocation({ quiet: true })
  }

  onMounted(() => {
    now.value = new Date()
    dayWatchKey = dayKey(now.value)
    bootstrapLocation()
    ready.value = true
    tickTimer = window.setInterval(() => {
      const next = new Date()
      now.value = next
      const key = dayKey(next)
      if (key !== dayWatchKey) dayWatchKey = key
    }, 1000)
  })

  onUnmounted(() => {
    if (tickTimer) window.clearInterval(tickTimer)
  })

  // Recompute when coords change (schedule is already computed).
  watch([latitude, longitude], () => {
    now.value = new Date()
  })

  return {
    now,
    ready,
    timezone,
    schedule,
    prayerRows,
    countdownLabel,
    countdownMs,
    locationSource,
    locationLabelKey,
    cityId,
    geoStatus,
    showCityPicker,
    cityOptions: CITY_OPTIONS,
    selectCity,
    requestIpLocation,
    formatClock,
    prayerIds: PRAYER_ORDER,
  }
}
