// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import PrayerTimesCard from './PrayerTimesCard.vue'

const KEY = 'athar-prayer-location'
const NAIROBI = { latitude: -1.2921, longitude: 36.8219 }
let fetchSpy, locate, wrapper

const saved = () => JSON.parse(localStorage.getItem(KEY))
const button = (text) => wrapper.findAll('button').find((b) => b.text() === text)

async function open(stored) {
  if (stored) localStorage.setItem(KEY, JSON.stringify(stored))
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  wrapper = mount(PrayerTimesCard, { global: { plugins: [i18n], directives: { dock: {} } } })
  await flushPromises()
}

beforeEach(() => {
  const data = new Map()
  vi.stubGlobal('localStorage', { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) })
  fetchSpy = vi.fn(() => Promise.reject(new Error('no network in this test')))
  locate = vi.fn()
  vi.stubGlobal('fetch', fetchSpy)
  Object.defineProperty(navigator, 'geolocation', { value: { getCurrentPosition: locate }, configurable: true })
})
afterEach(() => {
  wrapper.unmount()
  vi.unstubAllGlobals()
  delete navigator.geolocation
})

describe('the place for prayer times', () => {
  it.each([
    ['a first visit', undefined, 'Dar es Salaam, Tanzania'],
    ['a chosen city', { ...NAIROBI, source: 'city', labelKey: 'home.prayer.cityNairobi', cityId: 'nairobi' }, 'Nairobi, Kenya'],
    ['a place saved by the old lookup', { ...NAIROBI, source: 'ip', labelKey: 'home.prayer.cityNairobi', cityId: 'ip' }, 'Nairobi, Kenya'],
  ])('%s asks nobody and offers both ways to change it', async (_name, stored, place) => {
    await open(stored)
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(locate).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain(place)
    expect(button('Use my location')).toBeTruthy()
    expect(button('Change city')).toBeTruthy()
  })

  it('a tap uses the device location and keeps it on the device', async () => {
    locate.mockImplementation((ok) => ok({ coords: NAIROBI }))
    await open()
    await button('Use my location').trigger('click')
    expect(wrapper.text()).toContain('Nairobi, Kenya')
    expect(saved()).toMatchObject({ ...NAIROBI, source: 'geo' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('says so while the device is looking', async () => {
    await open()
    await button('Use my location').trigger('click')
    expect(wrapper.find('[role="status"]').text()).toBe(en.home.prayer.locating)
  })

  it('a refusal keeps the city, says what to do and opens the list', async () => {
    locate.mockImplementation((_ok, fail) => fail({ code: 1 }))
    await open()
    await button('Use my location').trigger('click')
    expect(wrapper.text()).toContain('Dar es Salaam, Tanzania')
    expect(wrapper.find('[role="status"]').text()).toBe(en.home.prayer.locationFailed)
    await button('Nairobi, Kenya').trigger('click')
    expect(saved()).toMatchObject({ source: 'city', cityId: 'nairobi' })
    expect(wrapper.find('[role="status"]').text()).toBe('')
  })

  it('a late answer does not replace a city chosen meanwhile', async () => {
    let answer
    locate.mockImplementation((ok) => { answer = ok })
    await open()
    await button('Use my location').trigger('click')
    await button('Change city').trigger('click')
    await button('Arusha, Tanzania').trigger('click')
    answer({ coords: NAIROBI })
    await flushPromises()
    expect(saved()).toMatchObject({ source: 'city', cityId: 'arusha' })
  })

  it('a device without location opens the list', async () => {
    delete navigator.geolocation
    await open()
    await button('Use my location').trigger('click')
    expect(button('Nairobi, Kenya')).toBeTruthy()
  })
})
