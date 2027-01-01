// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, mount } from '@vue/test-utils'
import { computed, nextTick, reactive, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import { QURAN_EDITIONS, modesForExperience, quranApi } from '@/api/quran'
import LargeAudioPlayer from './LargeAudioPlayer.vue'
import { setStudioSurface, studioSurface } from './studioSurface'

let wrapper

function makeBag(experience = 'learn', count = 7) {
  const modes = reactive({ ...modesForExperience(experience), wordSync: true })
  const tfMap = reactive({})
  const bag = {
    t: null,
    locale: ref('en'),
    modes,
    experience: ref(experience),
    translationLang: ref('en'),
    showTranslation: computed(() => modes.translation !== false),
    surahs: ref(Array.from({ length: 114 }, (_, i) => ({
      chapter: i + 1,
      name: i === 0 ? 'Al-Fatihah' : `Surah ${i + 1}`,
      englishname: `Surah ${i + 1}`,
      arabicname: `سورة ${i + 1}`,
      verses: [{ verse: 1, page: i * 5 + 1, juz: (i % 30) + 1 }],
    }))),
    activeSurah: computed(() => ({ name: 'Al-Fatihah', englishname: 'Al-Fathah', total_verses: count })),
    selectedChapter: ref(1),
    ayahs: ref(Array.from({ length: count }, (_, i) => ({
      verse: i + 1,
      arabic: `بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ${i + 1}`,
      words: ['بِسْمِ', 'اللَّهِ', 'الرَّحْمَٰنِ', 'الرَّحِيمِ'],
      translation: `English meaning ${i + 1}`,
    }))),
    ayahLoading: ref(false),
    ayahError: ref(''),
    playingVerse: ref(null),
    isPlaying: ref(false),
    reciterId: ref('Alafasy_128kbps'),
    progressPct: ref(18),
    playbackSpeed: ref(1),
    quranArSize: ref(1),
    repeatMode: ref('off'),
    sleepMinutes: ref(0),
    tafsirName: ref("Al-Sa'di"),
    tafsirMap: tfMap,
    loadTafsir: vi.fn(async (v) => { tfMap[v] = `التفسير الميسر لمعنى الآية رقم ${v}` }),
    tafsirText: (v) => tfMap[v] || '',
    tafsirIsLoading: () => false,
    toggleStickyPlay: vi.fn(),
    playVerse: vi.fn(),
    stepAyah: vi.fn(),
    seekProgress: vi.fn(),
    stepQuranSize: vi.fn(),
    toggleMode: vi.fn((k) => { modes[k] = !modes[k] }),
    selectChapter: vi.fn((n) => { bag.selectedChapter.value = n }),
    setRepeatMode: vi.fn((m) => { bag.repeatMode.value = m }),
    setAbRange: vi.fn((a, b) => { bag.repeatMode.value = 'range'; bag.range = [a, b] }),
    setSpeed: vi.fn((r) => { bag.playbackSpeed.value = r }),
    setSleep: vi.fn((m) => { bag.sleepMinutes.value = m }),
    copyShare: vi.fn(),
  }
  return bag
}

async function settle() {
  await nextTick()
  await nextTick()
  await new Promise(r => setTimeout(r, 20))
  await nextTick()
}

async function mountStudio(bag) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  bag.t = i18n.global.t
  wrapper = mount(LargeAudioPlayer, {
    global: { plugins: [i18n], provide: { quranReader: bag } },
  })
  await settle()
  return wrapper
}

const dq = (sel) => {
  const el = document.querySelector(sel)
  expect(el, `expected element ${sel}`).toBeTruthy()
  return new DOMWrapper(el)
}


beforeEach(() => {
  sessionStorage.clear()
  studioSurface.learn = 'inline'
  studioSurface.listen = 'fullscreen'
  vi.spyOn(quranApi, 'getChapter').mockImplementation(async (editionId, ch) => ({
    chapter: Array.from({ length: 7 }, (_, i) => ({ verse: i + 1, text: `${editionId}-${ch}-ayah-${i + 1}` })),
  }))
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('studioSurface shared surface state', () => {
  it('persists valid surface choices per tab and ignores unknown tabs/values safely', () => {
    setStudioSurface('learn', 'fullscreen')
    setStudioSurface('listen', 'mini')
    expect(studioSurface.learn).toBe('fullscreen')
    expect(studioSurface.listen).toBe('mini')
    expect(JSON.parse(sessionStorage.getItem('athar-quran-studio-surface'))).toEqual({ learn: 'fullscreen', listen: 'mini' })
    setStudioSurface('learn', 'broken-value')
    expect(studioSurface.learn).toBe('inline')
    setStudioSurface('bogus', 'mini')
    expect(Object.keys(studioSurface).sort()).toEqual(['learn', 'listen'])
  })
})

describe('Athar Recitation Studio', () => {
  it('opens Learning inline with all verses inside pane, translations & Tafsir off by default, with opt-in translation', async () => {
    const bag = makeBag('learn', 12)
    await mountStudio(bag)

    expect(studioSurface.learn).toBe('inline')
    expect(wrapper.find('section.studio-inline').exists()).toBe(true)
    expect(wrapper.find('section.studio-inline').attributes('role')).toBe('region')
    expect(wrapper.find('section.studio-inline').attributes('aria-modal')).toBeUndefined()
    expect(wrapper.findAll('.studio-verse-scroll [data-player-verse]')).toHaveLength(12)
    expect(bag.loadTafsir).not.toHaveBeenCalled()
    expect(wrapper.findAll('.tafsir-text')).toHaveLength(0)
    const select = wrapper.get('select.studio-source-select')
    expect(select.element.value).toBe('none')
    expect(wrapper.findAll('.verse-tr')).toHaveLength(0)

    await select.setValue('en')
    await settle()
    expect(wrapper.find('.verse-tr').text()).toBe('English meaning 1')

    await select.setValue('none')
    await settle()
    expect(wrapper.findAll('.verse-tr')).toHaveLength(0)
    expect(wrapper.find('#quran-reciter').exists()).toBe(true)
    expect(wrapper.findAll('#quran-reciter')).toHaveLength(1)
    expect(wrapper.text()).toContain('Kiswahili —')
    expect(QURAN_EDITIONS.en.label.startsWith('English')).toBe(true)
  })

  it('selecting Tafsir inside player loads visible verses lazily (not all verses at once) and renders Tafsir in pane', async () => {
    const bag = makeBag('learn', 20)
    await mountStudio(bag)
    expect(bag.loadTafsir).not.toHaveBeenCalled()

    await wrapper.get('select.studio-source-select').setValue('tafsir')
    await settle()

    expect(bag.loadTafsir.mock.calls.length).toBeGreaterThanOrEqual(1)
    expect(bag.loadTafsir.mock.calls.length).toBeLessThanOrEqual(8)
    expect(bag.loadTafsir.mock.calls.length).toBeLessThan(bag.ayahs.value.length)
    const paneTexts = wrapper.findAll('.studio-verse-scroll .tafsir-text').map(el => el.text())
    expect(paneTexts.length).toBeGreaterThanOrEqual(1)
    expect(paneTexts[0]).toContain('التفسير')
  })

  it('opens Listening fullscreen via Teleport modal, Tafsir off, Close -> mini bar, Mini Open restores fullscreen', async () => {
    const bag = makeBag('listen', 5)
    await mountStudio(bag)

    const dialog = dq('body > .studio-fullscreen[role="dialog"][aria-modal="true"]')
    expect(dialog.element).toBeTruthy()
    expect(document.querySelector('.studio-fullscreen select.studio-source-select').value).toBe('none')
    expect(bag.loadTafsir).not.toHaveBeenCalled()

    const prevOverflow = document.body.style.overflow
    expect(prevOverflow).toBe('hidden')
    await dq('.studio-fullscreen .studio-close-btn').trigger('click')
    await settle()

    expect(studioSurface.listen).toBe('mini')
    expect(document.querySelector('.studio-fullscreen')).toBeNull()
    expect(document.querySelectorAll('[role="dialog"][aria-modal="true"]')).toHaveLength(0)
    expect(document.body.style.overflow).toBe('')

    expect(wrapper.find('.studio-mini').exists()).toBe(true)
    expect(wrapper.find('.studio-mini').element.classList.contains('fixed')).toBe(true)
    expect(wrapper.findAll('.studio-mini .studio-verse-scroll')).toHaveLength(0)
    expect(wrapper.findAll('#quran-reciter')).toHaveLength(0)

    await wrapper.get('.studio-mini button.studio-open-mini').trigger('click')
    await settle()
    expect(studioSurface.listen).toBe('fullscreen')
    expect(document.querySelector('.studio-fullscreen')).toBeTruthy()
  })

  it('supports the inline -> fullscreen expand button without duplicate canonical Studio ids', async () => {
    const bag = makeBag('learn', 4)
    await mountStudio(bag)
    expect(wrapper.find('.studio-inline').exists()).toBe(true)
    await wrapper.get('button.studio-expand-btn').trigger('click')
    await settle()
    expect(studioSurface.learn).toBe('fullscreen')
    expect(document.querySelectorAll('.recitation-studio')).toHaveLength(1)
    expect(document.querySelectorAll('#quran-reciter')).toHaveLength(1)
  })

  it('drives Repeat (ayah & range A-B), Speed (1.25x) and Sleep (15m) menus plus Escape/outside-click dismiss', async () => {
    const bag = makeBag('learn', 7)
    await mountStudio(bag)

    // Repeat menu defaults closed and opens radio menu.
    expect(document.querySelectorAll('[role="menu"]').length).toBe(0)
    await wrapper.get('.studio-repeat-trigger').trigger('click')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    await (await wrapper.findAll('[role="menuitemradio"]')).find(b => b.text().includes('Repeat ayah')).trigger('click')
    expect(bag.setRepeatMode).toHaveBeenCalledWith('ayah')
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)

    // Range A-B drafts apply integer range through setAbRange.
    await wrapper.get('.studio-repeat-trigger').trigger('click')
    await wrapper.vm.$nextTick()
    const rangeRadio = wrapper.findAll('[role="menuitemradio"]').find(b => b.text().includes('Range'))
    await rangeRadio.trigger('click')
    await wrapper.vm.$nextTick()
    expect(bag.setAbRange).toHaveBeenCalled()
    const nums = wrapper.findAll('input[type="number"]')
    await nums[0].setValue(2)
    await nums[1].setValue(6)
    await wrapper.get('.deck-number-apply').trigger('click')
    expect(bag.setAbRange).toHaveBeenLastCalledWith(2, 6)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)

    // Speed radio calls validated setSpeed(1.25).
    await wrapper.get('.studio-speed-trigger').trigger('click')
    await wrapper.vm.$nextTick()
    const sp125 = wrapper.findAll('[role="menuitemradio"]').find(b => b.text().trim() === '1.25×')
    expect(sp125).toBeTruthy()
    await sp125.trigger('click')
    expect(bag.setSpeed).toHaveBeenCalledWith(1.25)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)

    // Sleep radio calls setSleep(15).
    await wrapper.get('.studio-sleep-trigger').trigger('click')
    await wrapper.vm.$nextTick()
    const sleep15 = wrapper.findAll('[role="menuitemradio"]')[2]
    await sleep15.trigger('click')
    expect(bag.setSleep).toHaveBeenCalledWith(15)
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)

    // Escape and outside pointerdown cleanly close popovers.
    await wrapper.get('.studio-repeat-trigger').trigger('click')
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)

    await wrapper.get('.studio-repeat-trigger').trigger('click')
    expect(wrapper.find('[role="menu"]').exists()).toBe(true)
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('toggles Word highlight button aria-pressed', async () => {
    const bag = makeBag('learn', 5)
    await mountStudio(bag)
    const btn = wrapper.get('button.studio-word-toggle')
    expect(btn.attributes('aria-pressed')).toBe('true')
    await btn.trigger('click')
    expect(btn.attributes('aria-pressed')).toBe('false')
    expect(bag.toggleMode).toHaveBeenCalledWith('wordSync')
  })

  it('runs transport, verse tap-to-play with queue, Current/All filter and A−/A+ size controls', async () => {
    const bag = makeBag('learn', 9)
    await mountStudio(bag)

    await wrapper.get('button.studio-play-btn').trigger('click')
    expect(bag.toggleStickyPlay).toHaveBeenCalledTimes(1)

    const thirdRowPlay = wrapper.findAll('.player-verse-btn')[2]
    await thirdRowPlay.trigger('click')
    expect(bag.playVerse).toHaveBeenCalledWith(3, expect.objectContaining({ queue: true }))

    expect(wrapper.findAll('.studio-verse-scroll .player-verse')).toHaveLength(9)
    const currentBtn = wrapper.findAll('button').find(b => b.text() === 'Current')
    await currentBtn.trigger('click')
    expect(wrapper.findAll('.studio-verse-scroll .player-verse')).toHaveLength(1)
    const allBtn = wrapper.findAll('button').find(b => b.text() === 'All verses')
    await allBtn.trigger('click')
    expect(wrapper.findAll('.studio-verse-scroll .player-verse')).toHaveLength(9)

    const sizeBtns = wrapper.findAll('button.size-btn')
    await sizeBtns[1].trigger('click')
    expect(bag.stepQuranSize).toHaveBeenCalledWith(1)

    // Changing source to Kiswahili hides English rows and fetches Kiswahili edition map.
    expect(wrapper.text()).toContain('Kiswahili — Ali Muhsin Al-Barwani')
    const sel = wrapper.get('select.studio-source-select')
    await sel.setValue('sw')
    await settle()
    expect(quranApi.getChapter).toHaveBeenCalledWith(QURAN_EDITIONS.sw.id, 1)
    expect(wrapper.find('.verse-tr').text()).toContain('-1-ayah-1')
    expect(wrapper.find('.verse-tr').text()).not.toBe('English meaning 1')
  })
})
