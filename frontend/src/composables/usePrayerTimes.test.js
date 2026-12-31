// @vitest-environment node
import { afterAll, describe, expect, it } from 'vitest'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import { dock } from '@/utils/dock'
import PrayerTimesCard from '@/components/home/PrayerTimesCard.vue'
import {
  CITY_OPTIONS,
  FALLBACK_CITY,
  formatClock,
  nearestCityLabelKey,
  resolveSchedule,
  storedTimezone,
} from './usePrayerTimes.js'

const TZ = 'Africa/Dar_es_Salaam'
const DAR = [-6.7924, 39.2083]
const MWANZA = [-2.5164, 32.9175]
const CASES = [
  ['Dar 2026-12-30', DAR, '2026-12-30', '04:47 12:26 15:53 18:41 19:55'],
  ['Dar 2027-03-01', DAR, '2027-03-01', '05:12 12:37 15:39 18:42 19:50'],
  ['Mwanza 2026-12-30', MWANZA, '2026-12-30', '05:21 12:52 16:17 18:59 20:12'],
]

const minutes = (hhmm) => hhmm.split(':').reduce((h, m) => Number(h) * 60 + Number(m))
const cityMinutes = (date) =>
  minutes(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date))

const originalTz = process.env.TZ
afterAll(() => {
  if (originalTz === undefined) delete process.env.TZ
  else process.env.TZ = originalTz
})

describe.each(['Africa/Dar_es_Salaam', 'America/New_York', 'Pacific/Auckland'])('prayer times, device in %s', (deviceTz) => {
  it.each(CASES)('%s', (_name, [lat, lon], day, expected) => {
    process.env.TZ = deviceTz
    const { slots } = resolveSchedule(lat, lon, new Date(`${day}T12:00:00+03:00`), TZ)
    expected.split(' ').forEach((want, i) => {
      expect(Math.abs(cityMinutes(slots[i].at) - minutes(want))).toBeLessThanOrEqual(1)
    })
  })

  it('uses the city day and rolls to tomorrow fajr after isha', () => {
    process.env.TZ = deviceTz
    // 00:30 in Dar is still the previous day in New York.
    const early = resolveSchedule(...DAR, new Date('2027-03-01T00:30:00+03:00'), TZ)
    expect(early.nextId).toBe('fajr')
    expect(early.nextAt.toISOString().slice(0, 13)).toBe('2027-03-01T02')
    const late = resolveSchedule(...DAR, new Date('2027-03-01T23:00:00+03:00'), TZ)
    expect(late.nextId).toBe('fajr')
    expect(late.nextAt.toISOString().slice(0, 13)).toBe('2027-03-02T02')
  })

  it('formats clock times in the city timezone', () => {
    process.env.TZ = deviceTz
    expect(formatClock(new Date('2026-12-30T04:47:00+03:00'), TZ)).toMatch(/4:47/)
  })
})

describe('locations', () => {
  it('gives every preset city a timezone', () => {
    expect(FALLBACK_CITY.nameKey).toBe('home.prayer.cityDar')
    expect(CITY_OPTIONS.map((c) => c.timezone)).toEqual([TZ, TZ, TZ, TZ, 'Africa/Nairobi'])
    expect(nearestCityLabelKey(...DAR)).toBe('home.prayer.cityDar')
    expect(nearestCityLabelKey(0, 0)).toBe('home.prayer.nearYou')
  })

  it('fills in a timezone for old or bad stored locations', () => {
    expect(storedTimezone({ latitude: -1.29, longitude: 36.82 })).toBe('Africa/Nairobi')
    expect(storedTimezone({ latitude: DAR[0], longitude: DAR[1], timezone: 'Nope/Nope' })).toBe(TZ)
    expect(storedTimezone({ latitude: 0, longitude: 0 })).toBeUndefined()
    expect(storedTimezone({ latitude: 0, longitude: 0, timezone: 'Europe/London' })).toBe('Europe/London')
  })
})

describe('server render of the card', () => {
  it('holds no times, countdown or next prayer name', async () => {
    const app = createSSRApp(PrayerTimesCard)
    app.use(createI18n({ legacy: false, locale: 'en', messages: { en } }))
    app.directive('dock', dock)
    const html = await renderToString(app)
    expect(html).not.toMatch(/\d{1,2}:\d{2}|1970|datetime=/)
    expect(html).not.toMatch(/<h2[^>]*>\s*(Fajr|Dhuhr|Asr|Maghrib|Isha)/)
  })
})
