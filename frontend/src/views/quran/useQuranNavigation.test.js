// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { computed, reactive, ref } from 'vue'
import { modesForExperience, QURAN_EDITIONS, quranApi } from '@/api/quran'
import { useQuranNavigation } from './useQuranNavigation'

vi.mock('@/api/quranPosition', () => ({ resumePosition: vi.fn(), savePosition: vi.fn() }))

// Marked placeholder lines, never Quran text.
const ar = { 1: 'آية 1', 2: 'آية 2' }
const en = { 1: 'English 1', 2: 'English 2' }
const sw = { 1: 'Swahili 1', 2: 'Swahili 2' }
const LINES = { [QURAN_EDITIONS.ar.id]: ar, [QURAN_EDITIONS.en.id]: en, [QURAN_EDITIONS.sw.id]: sw }

let wrapper = null

// Node's own localStorage is not usable here, so each test gets a plain one.
beforeEach(() => {
  const store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, String(value)),
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

/** `manual` holds every translation answer until the test calls answer(). */
async function openSurah(chapter, { lang = 'en', manual = false, failTranslation = false } = {}) {
  const held = []
  vi.spyOn(quranApi, 'getChapter').mockImplementation((editionId, n) => {
    const payload = {
      chapter: Object.entries(LINES[editionId]).map(([verse, text]) => ({
        verse: Number(verse),
        text: n === 1 ? text : `${text} of surah ${n}`,
      })),
    }
    if (editionId === QURAN_EDITIONS.ar.id) return Promise.resolve(payload)
    if (failTranslation) return Promise.reject(new Error('offline'))
    if (!manual) return Promise.resolve(payload)
    return new Promise((resolve, reject) => {
      held.push({ editionId, chapter: n, resolve: () => resolve(payload), reject })
    })
  })

  const modes = reactive({ ...modesForExperience('read'), translation: lang !== 'none' })
  const translationLang = ref(lang)
  const bag = {
    t: (key) => key,
    route: reactive({ query: {} }),
    modes,
    experience: ref('read'),
    translationLang,
    showTranslation: computed(() => Boolean(modes.translation) && translationLang.value !== 'none'),
    chapterTiming: ref(null),
    tafsirMap: ref({}),
    playingVerse: ref(null),
    stopAudio: vi.fn(),
    scrollToVerse: vi.fn(),
    ensureChapterTiming: vi.fn(),
    loadTafsir: vi.fn(),
    syncShareQuery: vi.fn(),
  }
  wrapper = mount({
    setup() {
      Object.assign(bag, useQuranNavigation(bag))
      return () => null
    },
  })
  bag.selectedChapter.value = chapter
  await flushPromises()

  /** Settles the oldest held request for a language. */
  async function answer(code, { fail = false, surah = chapter } = {}) {
    const i = held.findIndex(h => h.editionId === QURAN_EDITIONS[code].id && h.chapter === surah)
    const [request] = held.splice(i, 1)
    if (fail) request.reject(new Error('offline'))
    else request.resolve()
    await flushPromises()
  }

  return { q: bag, stopAudio: bag.stopAudio, answer }
}

describe('a change of translation', () => {
  it('keeps the recitation going', async () => {
    const { q, stopAudio } = await openSurah(1)
    const timing = { chapter: 1 }
    q.chapterTiming.value = timing
    stopAudio.mockClear()
    quranApi.getChapter.mockClear()
    q.withArabic.value = 'sw'
    await flushPromises()
    expect(stopAudio).not.toHaveBeenCalled()
    expect(q.ayahs.value[0].translation).toBe(sw[1])
    // Only the translation is asked for again.
    expect(quranApi.getChapter.mock.calls).toEqual([[QURAN_EDITIONS.sw.id, 1]])
    expect(q.chapterTiming.value).toStrictEqual(timing)
    expect(q.ayahLoading.value).toBe(false)
  })

  it('drops a slow English answer that arrives after Swahili', async () => {
    const { q, answer } = await openSurah(1, { lang: 'none', manual: true })
    q.withArabic.value = 'en'
    await flushPromises()
    q.withArabic.value = 'sw'
    await flushPromises()
    await answer('sw')
    await answer('en')
    expect(q.ayahs.value[0].translation).toBe(sw[1])
  })

  it('drops the answer for an older surah', async () => {
    const { q, answer } = await openSurah(1, { lang: 'none', manual: true })
    q.withArabic.value = 'sw'
    await flushPromises()
    q.selectedChapter.value = 2
    await flushPromises()
    await answer('sw', { surah: 2 })
    await answer('sw', { surah: 1 })
    expect(q.ayahs.value[0].translation).toBe(`${sw[1]} of surah 2`)
  })

  it('ignores the failure of a request that was replaced', async () => {
    const { q, answer } = await openSurah(1, { lang: 'none', manual: true })
    q.withArabic.value = 'en'
    await flushPromises()
    q.withArabic.value = 'sw'
    await flushPromises()
    await answer('sw')
    await answer('en', { fail: true })
    expect(q.translationError.value).toBe('')
    expect(q.ayahs.value[0].translation).toBe(sw[1])
  })

  it('leaves the Arabic on screen when it fails', async () => {
    const { q } = await openSurah(1, { failTranslation: true })
    expect(q.ayahs.value[0].arabic).toBe(ar[1])
    expect(q.ayahError.value).toBe('')
    expect(q.translationError.value).not.toBe('')
  })
})

describe('a change of surah', () => {
  it('stops the recitation and loads both texts', async () => {
    const { q, stopAudio } = await openSurah(1)
    stopAudio.mockClear()
    q.selectedChapter.value = 2
    await flushPromises()
    expect(stopAudio).toHaveBeenCalledTimes(1)
    expect(q.ayahs.value[0]).toMatchObject({ arabic: `${ar[1]} of surah 2`, translation: `${en[1]} of surah 2` })
  })
})

describe('withArabic', () => {
  it.each([
    ['none', 'none', false, false],
    ['en', 'en', true, false],
    ['sw', 'sw', true, false],
    ['tafsir', 'none', false, true],
  ])('%s sets the language, translation and Tafsir together', async (value, lang, translation, tafsir) => {
    const { q } = await openSurah(1, { lang: value === 'en' ? 'sw' : 'en' })
    q.withArabic.value = value
    await flushPromises()
    expect(q.withArabic.value).toBe(value)
    expect(q.translationLang.value).toBe(lang)
    expect(q.modes.translation).toBe(translation)
    expect(q.modes.tafsir).toBe(tafsir)
    expect(q.ayahs.value[0].translation).toBe({ none: '', en: en[1], sw: sw[1] }[lang])
  })

  it('turns Tafsir off again for a translation, and asks for the ayah being recited', async () => {
    const { q, stopAudio } = await openSurah(1)
    q.playingVerse.value = 2
    stopAudio.mockClear()
    q.withArabic.value = 'tafsir'
    await flushPromises()
    expect(q.loadTafsir).toHaveBeenLastCalledWith(2)
    q.withArabic.value = 'en'
    await flushPromises()
    expect(q.modes.tafsir).toBe(false)
    expect(stopAudio).not.toHaveBeenCalled()
  })
})
