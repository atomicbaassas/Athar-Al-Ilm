// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { createPinia } from 'pinia'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import ar from '@/i18n/ar.json'
import { QURAN_EDITIONS, quranApi } from '@/api/quran'
import { resumePosition, savePosition } from '@/api/quranPosition'
import QuranView from './QuranView.vue'
import { setPlayerState } from './playerState'
import { parsePlace } from './useQuranNavigation'

vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: '' }))
vi.mock('@/api/quranPosition', () => ({ resumePosition: vi.fn(), savePosition: vi.fn() }))

// Marked placeholder lines, never Quran text.
const COUNTS = { 1: 7, 2: 286, 3: 3 }
const chapters = Object.entries(COUNTS).map(([n, count]) => ({
  chapter: Number(n),
  name: `Surah ${n}`,
  englishname: `Meaning ${n}`,
  arabicname: `سورة ${n}`,
  verses: Array.from({ length: count }, (_, i) => ({ verse: i + 1 })),
}))
const LANGS = { [QURAN_EDITIONS.ar.id]: 'نص تجريبي', [QURAN_EDITIONS.en.id]: 'English', [QURAN_EDITIONS.sw.id]: 'Swahili' }
const lines = (edition, surah) => ({
  chapter: Array.from({ length: COUNTS[surah] === 286 ? 8 : COUNTS[surah] }, (_, i) => ({ verse: i + 1, text: `${LANGS[edition]} ${i + 1}` })),
})
const timing = (surah, reciter) => ({
  audioUrl: `https://audio.test/${reciter}/00${surah}.mp3`,
  verses: Array.from({ length: 8 }, (_, i) => ({ verse: i + 1, timestampFrom: i * 1000, timestampTo: (i + 1) * 1000, segments: [] })),
})

let wrapper
let scrolled
let media
let screen

/** A silent stand-in for the audio element: it keeps the events a real one sends. */
function fakeMedia() {
  const proto = window.HTMLMediaElement.prototype
  const play = vi.spyOn(proto, 'play').mockImplementation(function () {
    this.dispatchEvent(new Event('play'))
    return Promise.resolve()
  })
  const pause = vi.spyOn(proto, 'pause').mockImplementation(function () {
    this.dispatchEvent(new Event('pause'))
  })
  vi.spyOn(proto, 'load').mockImplementation(function () {
    if (this.getAttribute('src')) this.dispatchEvent(new Event('loadedmetadata'))
  })
  const time = new WeakMap()
  vi.spyOn(proto, 'currentTime', 'get').mockImplementation(function () { return time.get(this) || 0 })
  vi.spyOn(proto, 'currentTime', 'set').mockImplementation(function (value) { time.set(this, value) })
  return { play, pause }
}

/** A window that can be narrowed and widened across 1024px. */
function fakeScreen(wide) {
  const listeners = new Set()
  const query = {
    matches: wide,
    addEventListener: (_, fn) => listeners.add(fn),
    removeEventListener: (_, fn) => listeners.delete(fn),
  }
  vi.stubGlobal('matchMedia', () => query)
  return {
    async resize(toWide) {
      query.matches = toWide
      for (const fn of listeners) fn({ matches: toWide })
      await settle()
    },
  }
}

async function settle() {
  await flushPromises()
  await nextTick()
  await new Promise(resolve => setTimeout(resolve, 0))
  await flushPromises()
}

const Host = { components: { RouterView }, template: '<div id="athar-app"><header /><main><RouterView /></main></div>' }

async function visit(url, { locale = 'en', wide = false, from } = {}) {
  screen = fakeScreen(wide)
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div />' } },
      { path: '/quran', name: 'quran', component: QuranView },
      { path: '/quran/memorise', component: { template: '<div />' } },
      { path: '/quran/dua', component: { template: '<div />' } },
    ],
  })
  if (from) await router.push(from)
  router.push(url)
  await router.isReady()
  await flushPromises()
  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: [router, createPinia(), createI18n({ legacy: false, locale, messages: { en, ar } })] },
  })
  await settle()
  return { w: wrapper, router, audio: wrapper.find('audio').element }
}

const doc = () => new DOMWrapper(document.body)
const query = (router) => router.currentRoute.value.query
const home = () => wrapper.find('[data-quran-home]')
const row = (n) => wrapper.get(`[data-surah="${n}"]`)
const tap = async (target) => {
  await target.trigger('click')
  await settle()
}
const search = async (value) => {
  await wrapper.get('input[type="search"]').setValue(value)
  await settle()
}
const playAyah = async (n) => {
  await tap(wrapper.get(`#ayah-${n} button[aria-haspopup="menu"]`))
  await tap(wrapper.findAll('[role="menuitem"]').find(b => b.text() === `Play from ayah ${n}`))
  // Loading a surah empties the player; only a pause from here on counts.
  media.pause.mockClear()
}
const stepTo = async (audio, n) => {
  audio.currentTime = n - 0.5
  audio.dispatchEvent(new Event('timeupdate'))
  await settle()
}
const back = async (router) => {
  router.back()
  await settle()
}
const currentRow = () => document.querySelector('li[aria-current="true"]')?.id

beforeEach(() => {
  const data = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    clear: () => data.clear(),
  })
  sessionStorage.clear()
  setPlayerState('normal')
  scrolled = []
  window.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id) }
  media = fakeMedia()
  resumePosition.mockReset().mockResolvedValue(null)
  savePosition.mockReset()
  vi.spyOn(quranApi, 'getInfo').mockResolvedValue({
    chapters,
    juzs: { references: [
      { juz: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 2, verse: 4 } },
      { juz: 2, start: { chapter: 2, verse: 5 }, end: { chapter: 3, verse: 3 } },
    ] },
    pages: { references: [
      { page: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 1, verse: 7 } },
      { page: 2, start: { chapter: 2, verse: 1 }, end: { chapter: 2, verse: 286 } },
      { page: 3, start: { chapter: 3, verse: 1 }, end: { chapter: 3, verse: 3 } },
    ] },
  })
  vi.spyOn(quranApi, 'getChapter').mockImplementation(async (edition, n) => lines(edition, n))
  vi.spyOn(quranApi, 'getPage').mockImplementation(async () => ({ pages: [] }))
  vi.spyOn(quranApi, 'getChapterTiming').mockImplementation(async (n, reciter) => timing(n, reciter))
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  document.documentElement.removeAttribute('dir')
  document.documentElement.removeAttribute('style')
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('the phone’s surah list', () => {
  test('Back returns to the surah list, and the recitation goes on', async () => {
    const { router, audio } = await visit('/quran')
    await tap(row(2))
    expect(query(router).surah).toBe('2')
    expect(home().exists()).toBe(false)
    await playAyah(1)
    await stepTo(audio, 3)
    expect(currentRow()).toBe('ayah-3')
    await back(router)
    expect(home().exists()).toBe(true)
    expect(media.pause).not.toHaveBeenCalled()
    expect(media.play).toHaveBeenCalledTimes(1)
  })

  it('stays put while one file after another is recited', async () => {
    localStorage.setItem('athar-quran-reciter', 'Ghamadi_40kbps')
    const { router, audio } = await visit('/quran')
    await tap(row(2))
    await playAyah(1)
    await back(router)
    audio.dispatchEvent(new Event('ended'))
    await settle()
    expect(audio.src).toContain('002002.mp3')
    expect(query(router).surah).toBeUndefined()
    // Reopening the surah shows the ayah being recited.
    scrolled.length = 0
    await tap(row(2))
    expect(query(router)).toMatchObject({ surah: '2', ayah: '2' })
    expect(scrolled).toContain('ayah-2')
    expect(media.pause).not.toHaveBeenCalled()
  })

  it('is a screen of its own: opening adds to history, every later change replaces', async () => {
    const { router } = await visit('/quran')
    const push = vi.spyOn(router, 'push')
    await tap(row(2))
    expect(push).toHaveBeenCalledTimes(1)
    await tap(wrapper.get('nav[aria-label="Surahs"]').findAll('button').at(-1))
    expect(query(router).surah).toBe('3')
    expect(push).toHaveBeenCalledTimes(1)
    await back(router)
    expect(query(router).surah).toBeUndefined()
  })

  it('opens again from the back button above the reader', async () => {
    const { router } = await visit('/quran?surah=2&tab=read')
    await playAyah(1)
    await tap(wrapper.get('button[aria-label="Back to the surah list"]'))
    expect(query(router)).toEqual({ tab: 'read' })
    expect(home().exists()).toBe(true)
    expect(media.pause).not.toHaveBeenCalled()
  })

  it('changes surah from the sheet on the surah name, staying in the reader', async () => {
    const { router } = await visit('/quran')
    await tap(row(2))
    const push = vi.spyOn(router, 'push')
    await tap(wrapper.get('button[aria-label="Choose a surah, now Surah 2"]'))
    const sheet = () => doc().find('[role="dialog"]')
    await sheet().get('input[type="search"]').setValue('3')
    await tap(sheet().get('[data-surah="3"]'))
    expect(sheet().exists()).toBe(false)
    expect(query(router).surah).toBe('3')
    expect(push).not.toHaveBeenCalled()
    await back(router)
    expect(home().exists()).toBe(true)
  })

  it('follows the address through Back and Forward to another surah', async () => {
    const { w, router } = await visit('/quran?surah=1')
    await tap(wrapper.get('button[aria-label="Back to the surah list"]'))
    await tap(row(3))
    await back(router)
    await back(router)
    expect(query(router).surah).toBe('1')
    expect(w.findAll('ol.quran-ayahs li')).toHaveLength(7)
  })

  it('has one page heading, whichever half shows', async () => {
    await visit('/quran')
    expect(wrapper.findAll('h1').map(h => h.text())).toEqual(['Quran'])
    await tap(row(2))
    expect(wrapper.findAll('h1').map(h => h.text())).toEqual(['Surah 2'])
  })

  it('keeps the player out of the way until something is recited', async () => {
    const { router } = await visit('/quran')
    expect(wrapper.get('.quran-player').classes()).toContain('max-lg:hidden')
    await tap(row(2))
    await playAyah(1)
    await back(router)
    expect(wrapper.get('.quran-player').classes()).not.toContain('max-lg:hidden')
  })

  it('names each surah, with its meaning in the English interface only', async () => {
    await visit('/quran')
    expect(row(2).text()).toContain('Surah 2')
    expect(row(2).text()).toContain('Meaning 2')
    expect(row(2).text()).toContain('286 ayat')
    wrapper.unmount()
    await visit('/quran', { locale: 'ar' })
    expect(row(2).text()).toContain('سورة 2')
    expect(row(2).text()).toContain('286')
    expect(row(2).text()).not.toMatch(/Surah|Meaning/)
  })

  it('Practise there waits for a surah to be chosen', async () => {
    const { router } = await visit('/quran')
    await tap(wrapper.findAll('nav[aria-label="Experience"] button').find(b => b.text() === 'Practise'))
    expect(query(router).surah).toBeUndefined()
    expect(wrapper.get('.quran-dock').classes()).toContain('max-lg:hidden')
    await tap(row(2))
    expect(query(router)).toMatchObject({ surah: '2', tab: 'practice' })
  })
})

describe('Continue', () => {
  test('no Continue card on a first visit', async () => {
    await visit('/quran')
    expect(wrapper.find('[data-continue]').exists()).toBe(false)
    // Nothing was read, so nothing is remembered as read.
    expect(savePosition).not.toHaveBeenCalled()
  })

  it('opens the saved place, and its button recites from there', async () => {
    resumePosition.mockResolvedValue({ chapter: 2, verse: 5 })
    const { router, audio } = await visit('/quran')
    const card = wrapper.get('[data-continue]')
    expect(card.text()).toContain('Surah 2, ayah 5')
    await tap(card.get('button[aria-label="Play from ayah 5"]'))
    expect(query(router)).toMatchObject({ surah: '2', ayah: '5' })
    expect(currentRow()).toBe('ayah-5')
    expect(audio.currentTime).toBe(4)
  })

  it('follows the recitation, and pauses it from the list', async () => {
    const { router, audio } = await visit('/quran')
    await tap(row(2))
    await playAyah(1)
    await stepTo(audio, 3)
    await back(router)
    const card = wrapper.get('[data-continue]')
    expect(card.text()).toContain('Surah 2, ayah 3')
    await tap(card.get('button[aria-label="Pause"]'))
    expect(media.pause).toHaveBeenCalledTimes(1)
    expect(query(router).surah).toBeUndefined()
  })

  it('remembers a surah that was opened and read', async () => {
    const { router } = await visit('/quran')
    await tap(row(1))
    expect(savePosition).toHaveBeenLastCalledWith(1, 1)
    await back(router)
    expect(wrapper.get('[data-continue]').text()).toContain('Surah 1, ayah 1')
  })
})

describe('a place typed in the search', () => {
  const surahs = chapters

  test('reads a place', () => {
    expect(parsePlace('2:255', surahs)).toEqual({ chapter: 2, verse: 255 })
    expect(parsePlace('٢:٢٥٥', surahs)).toEqual({ chapter: 2, verse: 255 })
    expect(parsePlace('1:8', surahs)).toBeNull()
  })

  it.each(['', '2', '2:0', '4:1', '2:255:1', 'Surah 2'])('%s is not a place', (text) => {
    expect(parsePlace(text, surahs)).toBeNull()
  })

  it('opens that ayah', async () => {
    const { router } = await visit('/quran')
    await search('٢:٥')
    await tap(wrapper.get('[data-place]'))
    expect(query(router)).toMatchObject({ surah: '2', ayah: '5' })
    expect(scrolled).toContain('ayah-5')
  })

  it('opens it with Enter too, and in the surah already open', async () => {
    const { router } = await visit('/quran')
    await search('1:4')
    await wrapper.get('input[type="search"]').trigger('keydown', { key: 'Enter' })
    await settle()
    expect(query(router)).toMatchObject({ surah: '1', ayah: '4' })
    expect(scrolled).toContain('ayah-4')
  })

  it('a juz opens the reader at its first ayah', async () => {
    const { router } = await visit('/quran')
    await tap(wrapper.get('button[title="Filters"]'))
    ;[...document.querySelectorAll('[role="dialog"] button')].find(b => b.textContent.trim() === 'Juz').click()
    await flushPromises()
    await wrapper.get('[data-jump="juz"]').setValue('2')
    await tap(wrapper.findAll('button').find(b => b.text() === 'Go to Juz'))
    expect(query(router)).toMatchObject({ surah: '2', ayah: '5' })
  })
})

describe('the frame around the reader', () => {
  it('shows the page and juz of the place being read', async () => {
    const { audio } = await visit('/quran?surah=2')
    const facts = () => wrapper.get('[data-facts]').text()
    expect(facts()).toBe('286 ayat, page 2, juz 1')
    await playAyah(1)
    await stepTo(audio, 6)
    expect(facts()).toBe('286 ayat, page 2, juz 2')
  })

  it('opens the saved place on a computer when no surah is asked for', async () => {
    resumePosition.mockResolvedValue({ chapter: 3, verse: 2 })
    await visit('/quran', { wide: true })
    expect(wrapper.findAll('h1').map(h => h.text())).toEqual(['Surah 3'])
    expect(scrolled).toContain('ayah-2')
  })

  it('a computer changes surah from the list without adding to history', async () => {
    const { router } = await visit('/quran', { wide: true })
    const push = vi.spyOn(router, 'push')
    await tap(row(2))
    expect(query(router).surah).toBe('2')
    expect(push).not.toHaveBeenCalled()
  })

  it('offers settings beside the title once the player is hidden', async () => {
    await visit('/quran?surah=2', { wide: true })
    const title = () => wrapper.find('[data-title] button[data-settings]')
    expect(title().exists()).toBe(false)
    setPlayerState('hidden')
    await settle()
    await tap(title())
    expect(doc().get('[role="dialog"]').text()).toContain('Sleep timer')
  })

  it('never stops or restarts the recitation when the frame, list or view changes', async () => {
    const { router, audio } = await visit('/quran?surah=2')
    await playAyah(1)
    const src = audio.src

    // The window grows into the computer frame and back.
    await screen.resize(true)
    await screen.resize(false)
    // The list and back.
    await tap(wrapper.get('button[aria-label="Back to the surah list"]'))
    await stepTo(audio, 2)
    await screen.resize(true)
    await tap(row(2))
    await screen.resize(false)
    await tap(wrapper.get('button[aria-label="Back to the surah list"]'))
    await tap(row(2))
    // Mushaf page and ayah rows.
    await tap(wrapper.get('[data-settings]'))
    await doc().get('[role="dialog"] input[value="mushaf"]').setValue(true)
    await settle()
    await tap(wrapper.get('button[aria-label="Back to the surah list"]'))
    await tap(row(2))
    await tap(wrapper.get('[data-settings]'))
    await doc().get('[role="dialog"] input[value="cards"]').setValue(true)
    await settle()
    // The three player states.
    for (const state of ['hidden', 'open', 'normal']) {
      setPlayerState(state)
      await settle()
    }

    expect(query(router).surah).toBe('2')
    expect(audio.src).toBe(src)
    expect(audio.currentTime).toBe(1.5)
    expect(media.pause).not.toHaveBeenCalled()
    expect(media.play).toHaveBeenCalledTimes(1)
  })
})
