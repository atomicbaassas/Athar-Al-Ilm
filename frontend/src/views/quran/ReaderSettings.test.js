// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { computed, nextTick, reactive, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import ar from '@/i18n/ar.json'
import ReaderSettings from './ReaderSettings.vue'

/** The parts of the quranReader bag the settings touch, in their real shapes. */
function makeBag({ count = 7, reciter = 'Alafasy_128kbps', view = 'cards', size = 1 } = {}) {
  const abLoop = reactive({ start: null, end: null })
  const arabicWith = ref('en')
  const bag = {
    modes: reactive({ wordSync: true }),
    readView: ref(view),
    reciterId: ref(reciter),
    withArabic: computed({
      get: () => arabicWith.value,
      set: (value) => { bag.chooseArabic(value); arabicWith.value = value },
    }),
    chooseArabic: vi.fn(),
    repeatMode: ref('off'),
    abLoop,
    playbackSpeed: ref(1),
    sleepMinutes: ref(0),
    quranArSize: ref(size),
    ayahs: ref(Array.from({ length: count }, (_, i) => ({ verse: i + 1 }))),
    setReadView: vi.fn((value) => { bag.readView.value = value }),
    setRepeatMode: vi.fn((value) => {
      bag.repeatMode.value = value
      Object.assign(abLoop, value === 'range' ? { start: 1, end: 5 } : { start: null, end: null })
    }),
    setAbRange: vi.fn((start, end) => Object.assign(abLoop, { start, end })),
    setSpeed: vi.fn((value) => { bag.playbackSpeed.value = value }),
    setSleep: vi.fn((value) => { bag.sleepMinutes.value = value }),
    toggleMode: vi.fn((key) => { bag.modes[key] = !bag.modes[key] }),
    stepQuranSize: vi.fn((delta) => { bag.quranArSize.value += delta }),
    stopAudio: vi.fn(),
    playVerse: vi.fn(),
  }
  return bag
}

let wrapper = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.unstubAllGlobals()
})

function open(options = {}, { locale = 'en', modal = false, width = 360 } = {}) {
  vi.stubGlobal('matchMedia', () => ({ matches: width >= 1024, addEventListener() {}, removeEventListener() {} }))
  const bag = makeBag(options)
  wrapper = mount(ReaderSettings, {
    props: { modal },
    global: {
      plugins: [createI18n({ legacy: false, locale, messages: { en, ar } })],
      provide: { quranReader: bag },
      stubs: { teleport: true },
    },
  })
  return { bag, w: wrapper }
}

const group = (w, name) => w.findAll('fieldset').find((set) => set.find('legend').text() === name)
const choose = (w, name, value) => group(w, name).find(`input[value="${value}"]`).setValue()
const select = (w, label) => w.find(`select#${w.findAll('label').find((l) => l.text() === label).attributes('for')}`)
const boxes = (w) => w.findAll('input[type="number"]')

describe('ReaderSettings', () => {
  it('shows the rows in the agreed order, and no offline download', () => {
    const { w } = open()
    expect(w.find('h2').text()).toBe('Reader settings')
    expect(w.findAll('legend, label[for]').map((row) => row.text())).toEqual([
      'View', 'Reciter', 'Show with the Arabic', 'Repeat', 'Speed', 'Sleep timer', 'Word highlight', 'Arabic text size',
    ])
    expect(w.text()).not.toMatch(/download/i)
  })

  it('shows what the bag holds', () => {
    const { w } = open({ view: 'mushaf' })
    const chosen = (name) => group(w, name).findAll('input').find((input) => input.element.checked).element.value
    expect(chosen('View')).toBe('mushaf')
    expect(chosen('Show with the Arabic')).toBe('en')
    expect(chosen('Repeat')).toBe('off')
    expect(chosen('Speed')).toBe('1')
    expect(chosen('Word highlight')).toBe('on')
    expect(select(w, 'Reciter').element.value).toBe('Alafasy_128kbps')
    expect(select(w, 'Sleep timer').element.value).toBe('0')
  })

  it.each([
    ['View', 'mushaf', 'setReadView', 'mushaf'],
    ['Show with the Arabic', 'sw', 'chooseArabic', 'sw'],
    ['Repeat', 'ayah', 'setRepeatMode', 'ayah'],
    ['Speed', '1.25', 'setSpeed', 1.25],
    ['Word highlight', 'off', 'toggleMode', 'wordSync'],
  ])('%s: choosing %s calls the bag once', async (name, value, call, sent) => {
    const { w, bag } = open()
    await choose(w, name, value)
    expect(bag[call]).toHaveBeenCalledTimes(1)
    expect(bag[call]).toHaveBeenCalledWith(sent)
    expect(bag.stopAudio).not.toHaveBeenCalled()
  })

  it('sets the sleep timer in minutes, once', async () => {
    const { w, bag } = open()
    await select(w, 'Sleep timer').setValue('15')
    expect(bag.setSleep.mock.calls).toEqual([[15]])
    expect(bag.stopAudio).not.toHaveBeenCalled()
  })

  // The page that owns the audio watches reciterId and starts the same ayah again.
  it('changes the reciter and leaves the restart to the page', async () => {
    const { w, bag } = open()
    await select(w, 'Reciter').setValue('Husary_128kbps')
    expect(bag.reciterId.value).toBe('Husary_128kbps')
    expect(bag.stopAudio).not.toHaveBeenCalled()
    expect(bag.playVerse).not.toHaveBeenCalled()
  })

  it('steps the Arabic size, and stops at both ends', async () => {
    const { w, bag } = open()
    await w.find('button[aria-label="Larger Arabic"]').trigger('click')
    expect(bag.stepQuranSize.mock.calls).toEqual([[1]])
    expect(w.find('button[aria-label="Larger Arabic"]').attributes('aria-disabled')).toBe('true')
    await w.find('button[aria-label="Larger Arabic"]').trigger('click')
    await w.find('button[aria-label="Smaller Arabic"]').trigger('click')
    await w.find('button[aria-label="Smaller Arabic"]').trigger('click')
    expect(bag.stepQuranSize.mock.calls).toEqual([[1], [-1], [-1]])
    expect(w.find('button[aria-label="Smaller Arabic"]').attributes('aria-disabled')).toBe('true')
    await w.find('button[aria-label="Smaller Arabic"]').trigger('click')
    expect(bag.stepQuranSize).toHaveBeenCalledTimes(3)
    expect(bag.stopAudio).not.toHaveBeenCalled()
  })

  it('shows two boxes for a range, limited to the ayat of the surah', async () => {
    const { w, bag } = open()
    expect(boxes(w)).toHaveLength(0)
    await choose(w, 'Repeat', 'range')
    expect(bag.setRepeatMode.mock.calls).toEqual([['range']])
    expect(boxes(w).map((box) => [box.attributes('min'), box.attributes('max'), box.element.value]))
      .toEqual([['1', '7', '1'], ['1', '7', '5']])
  })

  it('sends a range typed backwards the right way round', async () => {
    const { w, bag } = open()
    await choose(w, 'Repeat', 'range')
    await boxes(w)[0].setValue('5')
    await boxes(w)[1].setValue('2')
    await w.find('form').trigger('submit')
    expect(bag.setAbRange.mock.calls).toEqual([[2, 5]])
    expect(bag.stopAudio).not.toHaveBeenCalled()
  })

  it('keeps a range inside the surah, and ignores an empty box', async () => {
    const { w, bag } = open()
    await choose(w, 'Repeat', 'range')
    await boxes(w)[0].setValue('')
    await w.find('form').trigger('submit')
    expect(bag.setAbRange).not.toHaveBeenCalled()
    await boxes(w)[0].setValue('0')
    await boxes(w)[1].setValue('999')
    await w.find('form').trigger('submit')
    expect(bag.setAbRange.mock.calls).toEqual([[1, 7]])
    expect(boxes(w).map((box) => box.element.value)).toEqual(['1', '7'])
  })

  it('offers word highlight only for a reciter with timings', async () => {
    const { w, bag } = open()
    bag.reciterId.value = 'Ghamadi_40kbps'
    await nextTick()
    expect(group(w, 'Word highlight')).toBeUndefined()
  })

  it('offers every reciter at any time, with word highlight on or off', async () => {
    const { w } = open()
    const disabled = () => w.findAll('option').filter((option) => option.element.disabled && option.element.closest('select') === w.get('select').element)
    expect(disabled()).toEqual([])
    await choose(w, 'Word highlight', 'off')
    expect(disabled()).toEqual([])
  })

  it('names the reciters in Arabic in the Arabic interface', () => {
    const { w } = open({}, { locale: 'ar' })
    expect(w.find('option[value="Alafasy_128kbps"]').text()).toBe('مشاري راشد العفاسي')
  })

  it('can be modal beside a usable page, and asks to be closed', async () => {
    const { w } = open({}, { modal: true, width: 1440 })
    expect(w.find('[role="dialog"]').attributes('aria-modal')).toBe('true')
    await w.find('button[aria-label="Close"]').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
})

describe('ReaderSettings with downloads switched on', () => {
  it('ends with the download row for the open surah and reciter, and the way to Downloads', async () => {
    vi.resetModules()
    vi.doMock('@/utils/offlineSwitch', () => ({ OFFLINE_DOWNLOADS: true }))
    vi.doMock('./DownloadControls.vue', () => ({
      // As the real module is marked, so the async component takes its default export.
      __esModule: true,
      default: { props: ['surah', 'reciter', 'translation', 'name'], template: '<p data-download>{{ surah }} {{ reciter }} {{ translation }} {{ name }}</p>' },
    }))
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    const { default: Settings } = await import('./ReaderSettings.vue')
    const bag = {
      ...makeBag(),
      selectedChapter: ref(67),
      activeSurah: ref({ chapter: 67, name: 'Al-Mulk' }),
      translationLang: ref('sw'),
    }
    wrapper = mount(Settings, {
      global: {
        plugins: [createI18n({ legacy: false, locale: 'en', messages: { en, ar } })],
        provide: { quranReader: bag },
        stubs: { teleport: true, RouterLink: RouterLinkStub },
      },
    })
    await vi.dynamicImportSettled()
    await flushPromises()

    expect(wrapper.get('[data-download]').text()).toBe('67 Alafasy_128kbps sw Al-Mulk')
    expect(wrapper.findComponent(RouterLinkStub).props('to')).toBe('/quran/downloads')
    vi.doUnmock('@/utils/offlineSwitch')
    vi.doUnmock('./DownloadControls.vue')
  })
})
