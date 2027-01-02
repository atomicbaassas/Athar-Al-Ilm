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
import QuranView from './QuranView.vue'
import { playerState, setPlayerState } from './playerState'

// The download switch, and what the device holds. Off unless a test turns it on.
const downloads = vi.hoisted(() => ({ on: false, get: vi.fn() }))
vi.mock('@/utils/offlineSwitch', () => ({ get OFFLINE_DOWNLOADS() { return downloads.on } }))
vi.mock('@/utils/offlineQuran', () => ({ getDownload: downloads.get }))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: '' }))
vi.mock('@/api/quranPosition', () => ({ resumePosition: vi.fn(async () => null), savePosition: vi.fn() }))

// Marked placeholder lines, never Quran text.
const COUNTS = { 1: 7, 2: 8, 3: 3 }
const LANGS = { [QURAN_EDITIONS.ar.id]: 'نص تجريبي', [QURAN_EDITIONS.en.id]: 'English', [QURAN_EDITIONS.sw.id]: 'Swahili' }
const lines = (edition, surah) => ({
  chapter: Array.from({ length: COUNTS[surah] }, (_, i) => ({ verse: i + 1, text: `${LANGS[edition]} ${i + 1}` })),
})
// Every timed reciter's file has the same name, as on the real source.
const timing = (surah, reciter) => ({
  audioUrl: `https://audio.test/${reciter}/00${surah}.mp3`,
  verses: Array.from({ length: COUNTS[surah] }, (_, i) => ({
    verse: i + 1, timestampFrom: i * 1000, timestampTo: (i + 1) * 1000, segments: [],
  })),
})

let wrapper
let scrolled
let media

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
  const load = vi.spyOn(proto, 'load').mockImplementation(function () {
    if (this.getAttribute('src')) this.dispatchEvent(new Event('loadedmetadata'))
  })
  const time = new WeakMap()
  vi.spyOn(proto, 'currentTime', 'get').mockImplementation(function () { return time.get(this) || 0 })
  vi.spyOn(proto, 'currentTime', 'set').mockImplementation(function (value) { time.set(this, value) })
  return { play, pause, load }
}

async function settle() {
  await flushPromises()
  await nextTick()
  await flushPromises()
}

const Host = { components: { RouterView }, template: '<div id="athar-app"><header /><main><RouterView /></main></div>' }

async function visit(url, { locale = 'en' } = {}) {
  // The app sets the reading direction on <html>.
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/quran', name: 'quran', component: QuranView },
      { path: '/quran/memorise', component: { template: '<div />' } },
      { path: '/quran/dua', component: { template: '<div />' } },
    ],
  })
  router.push(url)
  await router.isReady()
  wrapper = mount(Host, {
    attachTo: document.body,
    global: { plugins: [router, createPinia(), createI18n({ legacy: false, locale, messages: { en, ar } })] },
  })
  await settle()
  return { w: wrapper, router, route: router.currentRoute.value, audio: wrapper.find('audio').element }
}

const doc = () => new DOMWrapper(document.body)
const button = (name) => doc().get(`button[aria-label="${name}"]`)
const tab = (w, name) => w.findAll('nav[aria-label="Experience"] button').find(b => b.text() === name)
const currentRow = () => document.querySelector('li[aria-current="true"]')?.id
const play = async () => {
  await wrapper.get('.quran-player section').get('button[aria-label="Play surah"]').trigger('click')
  await settle()
  // Loading a surah empties the player; only a pause from here on counts.
  media.pause.mockClear()
}
const openSettings = async () => {
  await wrapper.get('[data-settings]').trigger('click')
  await settle()
  return doc().get('[role="dialog"]')
}
const choose = async (value) => {
  await doc().get(`[role="dialog"] input[value="${value}"]`).setValue(true)
  await settle()
}
const chooseReciter = async (id) => {
  await doc().get('[role="dialog"] select').setValue(id)
  await settle()
}
const end = async (audio) => {
  audio.dispatchEvent(new Event('ended'))
  await settle()
}
const at = async (audio, seconds) => {
  audio.currentTime = seconds
  audio.dispatchEvent(new Event('timeupdate'))
  await settle()
}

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
  downloads.on = false
  downloads.get.mockReset().mockResolvedValue({ state: 'ready' })
  scrolled = []
  window.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.id) }
  media = fakeMedia()
  vi.spyOn(quranApi, 'getInfo').mockResolvedValue({
    chapters: Object.entries(COUNTS).map(([n, count]) => ({
      chapter: Number(n), name: `Surah ${n}`, englishname: `Meaning ${n}`, arabicname: `سورة ${n}`, verses: Array.from({ length: count }, (_, i) => ({ verse: i + 1 })),
    })),
    juzs: { references: [] },
    pages: { references: [1, 2, 3].map(n => ({ page: n, start: { chapter: n, verse: 1 }, end: { chapter: n, verse: COUNTS[n] } })) },
  })
  vi.spyOn(quranApi, 'getChapter').mockImplementation(async (edition, n) => lines(edition, n))
  vi.spyOn(quranApi, 'getPage').mockImplementation(async () => ({ pages: [] }))
  vi.spyOn(quranApi, 'getChapterTiming').mockImplementation(async (n, reciter) => timing(n, reciter))
  vi.spyOn(quranApi, 'getTafsir').mockImplementation(async (_n, verse) => ({ name: 'Tafsir', text: `تفسير ${verse}` }))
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

describe('one Read tab', () => {
  test.each(['tab=learn', 'tab=listen', 'mode=learn', 'mode=listen'])('%s opens Read at the same ayah', async (old) => {
    const { route, w } = await visit(`/quran?surah=2&ayah=5&${old}`)
    expect(route.query).toEqual({ surah: '2', ayah: '5', tab: 'read' })
    expect(w.get('[aria-current="page"]').text()).toBe('Read')
    expect(scrolled).toContain('ayah-5')
  })

  test('practice links still open Practise', async () => {
    expect((await visit('/quran?tab=practice&surah=1')).route.query.tab).toBe('practice')
  })

  it('offers Read, Memorise, Practise and Du\'a', async () => {
    const { w } = await visit('/quran')
    const tabs = w.get('nav[aria-label="Experience"]').findAll('a, button').map(t => t.text())
    expect(tabs).toEqual(['Read', 'Memorise', 'Practise', 'Du\'a'])
  })

  it.each(['learn', 'listen', 'read', null])('a saved %s tab opens Read', async (saved) => {
    if (saved) localStorage.setItem('athar-quran-experience', saved)
    const { route } = await visit('/quran')
    expect(route.query.tab).toBe('read')
  })

  it('starts with the player, English and no Tafsir', async () => {
    const { w } = await visit('/quran')
    expect(w.find('.quran-player').exists()).toBe(true)
    expect(w.get('#ayah-1').text()).toContain('English 1')
    expect(w.find('[data-tafsir]').exists()).toBe(false)
    const settings = await openSettings()
    expect(settings.findAll('fieldset').find(f => f.text().startsWith('Word highlight')).get('input[value="on"]').element.checked).toBe(true)
  })

  it.each([['sw', 'Swahili 1'], ['none', null]])('keeps a saved translation of %s', async (saved, shown) => {
    localStorage.setItem('athar-quran-translation', saved)
    const { w } = await visit('/quran')
    const row = w.get('#ayah-1')
    if (shown) expect(row.text()).toContain(shown)
    else expect(row.find('.ayah-translation').exists()).toBe(false)
  })

  it('keeps word highlight off for a learner who switched it off in Learning', async () => {
    localStorage.setItem('athar-quran-tab-overrides', JSON.stringify({ learn: { wordSync: false } }))
    await visit('/quran')
    await play()
    expect(quranApi.getChapterTiming).not.toHaveBeenCalled()
  })

  it('shows a Mushaf reader the page of the linked surah', async () => {
    localStorage.setItem('athar-quran-readview', 'mushaf')
    await visit('/quran?surah=3&tab=listen')
    expect(quranApi.getPage).toHaveBeenLastCalledWith(expect.any(String), 3)
  })
})

describe('the recitation carries on', () => {
  /** Everything a learner may do while listening; none of it may stop the audio. */
  const meanwhile = [
    async () => { setPlayerState('hidden'); await settle() },
    async () => { setPlayerState('normal'); await settle() },
    async () => { setPlayerState('open'); await settle() },
    async () => { await openSettings(); await choose('sw') },
    async () => { await choose('tafsir') },
    async (w) => { await tab(w, 'Read').trigger('click'); await settle() },
  ]

  it('from the first ayah to the last of the timed recording', async () => {
    const { w, audio } = await visit('/quran')
    await play()
    expect(audio.src).toBe('https://audio.test/7/001.mp3')
    for (let verse = 2; verse <= 7; verse += 1) {
      await meanwhile[verse - 2](w)
      await at(audio, verse - 0.5)
      expect(currentRow()).toBe(`ayah-${verse}`)
    }
    expect(media.pause).not.toHaveBeenCalled()
    expect(media.play).toHaveBeenCalledTimes(1)
    await end(audio)
    expect(audio.getAttribute('src')).toBeNull()
  })

  it('from the first ayah to the last, one file per ayah', async () => {
    localStorage.setItem('athar-quran-reciter', 'Ghamadi_40kbps')
    const { w, audio } = await visit('/quran')
    await play()
    const heard = [audio.src]
    for (let verse = 2; verse <= 7; verse += 1) {
      await meanwhile[verse - 2](w)
      await end(audio)
      heard.push(audio.src)
    }
    expect(heard).toEqual([1, 2, 3, 4, 5, 6, 7].map(v => `https://everyayah.com/data/Ghamadi_40kbps/00100${v}.mp3`))
    expect(media.pause).not.toHaveBeenCalled()
    await end(audio)
    expect(audio.getAttribute('src')).toBeNull()
  })

  it('stops on the way to Practise', async () => {
    const { w } = await visit('/quran')
    await play()
    await tab(w, 'Practise').trigger('click')
    await settle()
    expect(media.pause).toHaveBeenCalled()
    expect(w.find('.quran-player').exists()).toBe(false)
    expect(w.find('.quran-dock').exists()).toBe(true)
  })

  it('stops on the way back from Practise', async () => {
    const { w } = await visit('/quran?tab=practice')
    await w.get('.quran-dock button[aria-label="Hear again"], .quran-dock .quran-play-btn').trigger('click')
    await settle()
    media.pause.mockClear()
    await tab(w, 'Read').trigger('click')
    await settle()
    expect(media.pause).toHaveBeenCalled()
    expect(w.find('.quran-player').exists()).toBe(true)
    expect(w.find('.quran-dock').exists()).toBe(false)
  })
})

describe('the learner hears the chosen reciter', () => {
  it('without word highlight when the saved reciter has no timings', async () => {
    localStorage.setItem('athar-quran-reciter', 'Ghamadi_40kbps')
    const { audio } = await visit('/quran')
    await play()
    expect(audio.src).toBe('https://everyayah.com/data/Ghamadi_40kbps/001001.mp3')
    expect(quranApi.getChapterTiming).not.toHaveBeenCalled()
  })

  it('after changing the reciter while paused', async () => {
    const { audio } = await visit('/quran')
    await play()
    await at(audio, 2.5)
    await button('Pause').trigger('click')
    await openSettings()
    await chooseReciter('Husary_128kbps')
    await play()
    expect(audio.src).toBe('https://audio.test/6/001.mp3')
    expect(audio.currentTime).toBe(2)
    expect(currentRow()).toBe('ayah-3')
  })

  it('after changing the reciter while paused, to one without timings', async () => {
    const { audio } = await visit('/quran')
    await play()
    await button('Pause').trigger('click')
    await openSettings()
    await chooseReciter('Ghamadi_40kbps')
    await play()
    expect(audio.src).toBe('https://everyayah.com/data/Ghamadi_40kbps/001001.mp3')
  })

  it('after changing the reciter during a recording with the same file name', async () => {
    const { audio } = await visit('/quran')
    await play()
    await at(audio, 2.5)
    await openSettings()
    await chooseReciter('Husary_128kbps')
    expect(audio.src).toBe('https://audio.test/6/001.mp3')
    expect(currentRow()).toBe('ayah-3')
  })

  it('and it goes on when the reciter is changed twice before the first has loaded', async () => {
    const { audio } = await visit('/quran')
    await play()
    let release
    quranApi.getChapterTiming.mockImplementationOnce(() => new Promise((resolve) => { release = resolve }))
    await openSettings()
    await chooseReciter('Husary_128kbps')
    audio.dispatchEvent(new Event('pause'))
    await chooseReciter('Hani_Rifai_192kbps')
    release(timing(1, 6))
    await settle()
    expect(audio.src).toBe('https://audio.test/5/001.mp3')
  })

  it('with no highlight without word timings, and the highlight again with them', async () => {
    quranApi.getChapterTiming.mockImplementation(async (n, reciter) => ({
      ...timing(n, reciter),
      verses: timing(n, reciter).verses.map(v => ({ ...v, segments: [{ word: 1, from: v.timestampFrom, to: v.timestampTo }] })),
    }))
    const highlighted = () => document.querySelectorAll('.quran-word--active').length
    const { audio } = await visit('/quran')
    await play()
    await at(audio, 0.5)
    expect(highlighted()).toBe(1)
    await openSettings()
    await chooseReciter('Ghamadi_40kbps')
    expect(audio.src).toBe('https://everyayah.com/data/Ghamadi_40kbps/001001.mp3')
    await at(audio, 0.5)
    expect(highlighted()).toBe(0)
    await chooseReciter('Husary_128kbps')
    await at(audio, 0.5)
    expect(audio.src).toBe('https://audio.test/6/001.mp3')
    expect(highlighted()).toBe(1)
    // Their own on/off choice is as they left it.
    expect(localStorage.getItem('athar-quran-tab-overrides')).toBeNull()
  })
})

const key = async (code, target = document.body) => {
  const event = new KeyboardEvent('keydown', { code, key: code === 'Space' ? ' ' : code, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  await settle()
  return event
}

describe('Space', () => {
  it('scrolls the page while nothing has been recited', async () => {
    await visit('/quran')
    const event = await key('Space')
    expect(event.defaultPrevented).toBe(false)
    expect(media.play).not.toHaveBeenCalled()
  })

  it('pauses and plays a recitation once one has been started', async () => {
    await visit('/quran')
    await play()
    await key('Space')
    expect(media.pause).toHaveBeenCalledTimes(1)
    await key('Space')
    expect(media.play).toHaveBeenCalledTimes(2)
  })

  it('plays in the open player', async () => {
    await visit('/quran')
    setPlayerState('open')
    await settle()
    const event = await key('Space', document.activeElement)
    expect(event.defaultPrevented).toBe(true)
    expect(media.play).toHaveBeenCalledTimes(1)
  })
})

describe('arrow keys follow the reading direction', () => {
  it.each([['en', 'ArrowRight', 'ArrowLeft'], ['ar', 'ArrowLeft', 'ArrowRight']])('%s: %s is the next ayah', async (locale, next, previous) => {
    const { w, audio } = await visit('/quran', { locale })
    await w.get('.quran-player section button.play').trigger('click')
    await settle()
    await key(next)
    expect(currentRow()).toBe('ayah-2')
    await key(previous)
    expect(currentRow()).toBe('ayah-1')
    setPlayerState('open')
    await settle()
    await key(next, document.activeElement)
    expect(currentRow()).toBe('ayah-2')
    expect(audio.src).toContain('001.mp3')
  })

  it.each([['en', 'ArrowRight'], ['ar', 'ArrowLeft']])('%s: %s turns to the next Mushaf page', async (locale, next) => {
    localStorage.setItem('athar-quran-readview', 'mushaf')
    await visit('/quran?surah=1', { locale })
    await key(next)
    expect(quranApi.getPage).toHaveBeenLastCalledWith(expect.any(String), 2)
  })

  it('in the open player over a Mushaf page, step the ayat and leave the page and the recitation', async () => {
    localStorage.setItem('athar-quran-readview', 'mushaf')
    const { audio, router } = await visit('/quran?surah=1')
    await play()
    setPlayerState('open')
    await settle()
    await key('ArrowRight', document.activeElement)
    expect(router.currentRoute.value.query.surah).toBe('1')
    expect(audio.src).toContain('001.mp3')
    expect(audio.getAttribute('src')).not.toBeNull()
    expect(media.pause).not.toHaveBeenCalled()
  })
})

describe('the Arabic interface names surahs in Arabic only', () => {
  const english = /Surah \d|Meaning \d/

  it('in the picker, the heading, the list and the player', async () => {
    const { w } = await visit('/quran?surah=2', { locale: 'ar' })
    expect(w.text()).toContain('سورة 2')
    expect(w.text()).not.toMatch(english)
    await w.get('.quran-player section button.play').trigger('click')
    setPlayerState('open')
    await settle()
    expect(doc().get('[role="dialog"]').text()).toContain('سورة 2')
    expect(document.body.textContent).not.toMatch(english)
  })

  it('while a surah is on its way', async () => {
    quranApi.getChapter.mockReturnValue(new Promise(() => {}))
    const { w } = await visit('/quran?surah=2', { locale: 'ar' })
    await new Promise(resolve => setTimeout(resolve, 600))
    expect(w.text()).toContain('سورة 2')
    expect(w.text()).not.toMatch(english)
  })

  it('on a Mushaf page', async () => {
    localStorage.setItem('athar-quran-readview', 'mushaf')
    quranApi.getPage.mockImplementation(async () => ({ pages: [{ chapter: 1, verse: 1, text: 'نص تجريبي' }] }))
    const { w } = await visit('/quran?surah=1', { locale: 'ar' })
    expect(w.get('.mushaf').text()).toContain('سورة 1')
    expect(w.text()).not.toMatch(english)
  })
})

describe('what can be reached from Read', () => {
  it('the settings, with the sleep timer, word highlight and range', async () => {
    await visit('/quran')
    const settings = await openSettings()
    expect(settings.attributes('aria-modal')).toBe('true')
    expect(settings.text()).toContain('Sleep timer')
    expect(settings.text()).toContain('Word highlight')
    await choose('range')
    expect(doc().findAll('[role="dialog"] input[type="number"]')).toHaveLength(2)
  })

  it('the settings from the open player, over it', async () => {
    await visit('/quran')
    setPlayerState('open')
    await settle()
    await doc().get('[role="dialog"] button[aria-label="Reader settings"]').trigger('click')
    await settle()
    const sheet = doc().findAll('[role="dialog"]').at(-1)
    expect(sheet.text()).toContain('Sleep timer')
    expect(sheet.attributes('aria-modal')).toBe('true')
    await button('Close').trigger('click')
    await settle()
    expect(playerState.value).toBe('open')
  })

  it('beside the page on a computer, with room left for the player and the header', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
    await visit('/quran')
    const settings = await openSettings()
    expect(settings.attributes('aria-modal')).toBeUndefined()
    const root = document.documentElement.style
    expect(root.getPropertyValue('--sheet-bottom')).toContain('77px')
    setPlayerState('hidden')
    await settle()
    expect(root.getPropertyValue('--sheet-bottom')).toContain('54px')
    // The open player is not left under a panel that was beside the page.
    setPlayerState('open')
    await settle()
    expect(doc().findAll('[role="dialog"]')).toHaveLength(1)
    expect(root.getPropertyValue('--sheet-bottom')).toBe('')
  })

  it('does not play or skip from keys pressed in the settings', async () => {
    await visit('/quran')
    const settings = await openSettings()
    await settings.trigger('keydown', { code: 'Space' })
    await settle()
    expect(media.play).not.toHaveBeenCalled()
  })

  it('a jump to a time within the ayah, over the progress line', async () => {
    const { w, audio } = await visit('/quran')
    await play()
    await w.get('.quran-player input[type="range"]').setValue('50')
    await settle()
    expect(audio.currentTime).toBe(0.5)
  })

  it('the previous and next surah, after the last ayah', async () => {
    const { w, router } = await visit('/quran?surah=2')
    const nav = () => w.get('nav[aria-label="Surahs"]')
    await nav().findAll('button').find(b => b.text() === 'Next surah').trigger('click')
    await settle()
    expect(router.currentRoute.value.query.surah).toBe('3')
    expect(nav().findAll('button').find(b => b.text() === 'Previous surah').attributes('disabled')).toBeUndefined()
  })

  it('another surah by swiping', async () => {
    const { w, router } = await visit('/quran?surah=2')
    const list = w.get('ol.quran-ayahs')
    await list.trigger('touchstart', { changedTouches: [{ clientX: 300, clientY: 0 }] })
    await list.trigger('touchend', { changedTouches: [{ clientX: 100, clientY: 0 }] })
    await settle()
    expect(router.currentRoute.value.query.surah).toBe('3')
  })

  it('Tafsir for the rows near the screen', async () => {
    const seen = []
    vi.stubGlobal('IntersectionObserver', class {
      observe(el) { seen.push(el.dataset.verse) }
      disconnect() {}
    })
    await visit('/quran')
    await openSettings()
    await choose('tafsir')
    expect(seen).toEqual(['1', '2', '3', '4', '5', '6', '7'])
  })

  it('a Try again button when the Arabic fails', async () => {
    quranApi.getChapter.mockRejectedValue(new Error('offline'))
    const { w } = await visit('/quran')
    expect(w.text()).toContain(en.quran.loadError)
    quranApi.getChapter.mockImplementation(async (edition, n) => lines(edition, n))
    await w.get('[data-retry]').trigger('click')
    await settle()
    expect(w.find('[data-retry]').exists()).toBe(false)
    expect(w.findAll('ol.quran-ayahs li')).toHaveLength(7)
  })

  it('a Try again button when only the translation fails', async () => {
    quranApi.getChapter.mockImplementation(async (edition, n) => {
      if (edition !== QURAN_EDITIONS.ar.id) throw new Error('offline')
      return lines(edition, n)
    })
    const { w } = await visit('/quran')
    expect(w.text()).toContain(en.quran.translationError)
    await play()
    quranApi.getChapter.mockImplementation(async (edition, n) => lines(edition, n))
    await w.get('[data-retry]').trigger('click')
    await settle()
    expect(w.find('[data-retry]').exists()).toBe(false)
    expect(w.get('#ayah-1').text()).toContain('English 1')
    expect(media.pause).not.toHaveBeenCalled()
  })

  it('the surah list, which imports its loading sign', async () => {
    quranApi.getInfo.mockReturnValue(new Promise(() => {}))
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    await visit('/quran')
    expect(warn.mock.calls.flat().join(' ')).not.toContain('Failed to resolve component')
  })
})

describe('a downloaded surah', () => {
  const FILE = (verse, reciter = 'Alafasy_128kbps') => `https://everyayah.com/data/${reciter}/00100${verse}.mp3`
  const highlighted = () => document.querySelectorAll('.quran-word--active').length

  it('is not looked for while downloads are switched off', async () => {
    const { audio } = await visit('/quran')
    await play()
    expect(audio.src).toBe('https://audio.test/7/001.mp3')
    expect(downloads.get).not.toHaveBeenCalled()
  })

  it('plays its own ayah files from the first to the last, without word highlight', async () => {
    downloads.on = true
    const { audio } = await visit('/quran?surah=1')
    await play()
    const heard = [audio.src]
    for (let verse = 2; verse <= 7; verse += 1) {
      await at(audio, 0.5)
      expect(highlighted()).toBe(0)
      await end(audio)
      heard.push(audio.src)
      expect(currentRow()).toBe(`ayah-${verse}`)
    }
    expect(heard).toEqual([1, 2, 3, 4, 5, 6, 7].map(v => FILE(v)))
    expect(downloads.get).toHaveBeenCalledWith({ surah: 1, reciter: 'Alafasy_128kbps' })
    await end(audio)
    expect(audio.getAttribute('src')).toBeNull()
  })

  it.each([
    ['is only partly there', () => downloads.get.mockResolvedValue({ state: 'partial' })],
    ['is still downloading', () => downloads.get.mockResolvedValue({ state: 'downloading' })],
    ['was never downloaded', () => downloads.get.mockResolvedValue(null)],
    ['cannot be looked up', () => downloads.get.mockRejectedValue(new Error('broken store'))],
  ])('plays as ever when it %s', async (_, arrange) => {
    downloads.on = true
    arrange()
    const { audio } = await visit('/quran?surah=1')
    await play()
    expect(audio.src).toBe('https://audio.test/7/001.mp3')
  })

  it('keeps the recitation going when a download ends or is removed', async () => {
    downloads.on = true
    downloads.get.mockResolvedValue(null)
    const { audio } = await visit('/quran?surah=1')
    await play()
    downloads.get.mockResolvedValue({ state: 'ready' })
    await at(audio, 2.5)
    expect(audio.src).toBe('https://audio.test/7/001.mp3')
    expect(media.pause).not.toHaveBeenCalled()
    expect(media.play).toHaveBeenCalledTimes(1)
  })

  it.each([['with downloads on', true], ['with word highlight off', false]])('repeats a range through each of its ayat, %s', async (_, on) => {
    downloads.on = on
    if (!on) localStorage.setItem('athar-quran-tab-overrides', JSON.stringify({ read: { wordSync: false } }))
    const { audio } = await visit('/quran?surah=1')
    await play()
    await openSettings()
    await choose('range')
    const heard = [audio.src]
    for (let n = 0; n < 6; n += 1) {
      await end(audio)
      heard.push(audio.src)
    }
    expect(heard).toEqual([1, 2, 3, 4, 5, 1, 2].map(v => FILE(v)))
  })

  it('does not wait for ever for a recording that never loads', async () => {
    const { audio } = await visit('/quran?surah=1')
    media.load.mockImplementation(() => {})
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      await wrapper.get('.quran-player section').get('button[aria-label="Play surah"]').trigger('click')
      await flushPromises()
      expect(media.play).not.toHaveBeenCalled()
      await vi.advanceTimersByTimeAsync(15000)
      await flushPromises()
      expect(media.play).toHaveBeenCalledTimes(1)
      expect(audio.src).toBe('https://audio.test/7/001.mp3')
    } finally {
      vi.useRealTimers()
    }
  })

  it('says so when a recording cannot be loaded', async () => {
    const { audio } = await visit('/quran?surah=1')
    media.load.mockImplementation(function () { if (this.getAttribute('src')) this.dispatchEvent(new Event('error')) })
    media.play.mockRejectedValue(new Error('no source'))
    await play()
    expect(audio.src).toBe('https://audio.test/7/001.mp3')
    expect(wrapper.text()).toContain(en.quran.audioError)
  })
})
