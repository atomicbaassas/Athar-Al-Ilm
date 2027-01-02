// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, inject, nextTick, reactive, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import { modesForExperience, splitAyahWords, tafsirCacheKey } from '@/api/quran'
import AyahRow from './AyahRow.vue'
import { useVisibleTafsir } from './useVisibleTafsir'

// Stand-in text, not Quran text: marks and a double space, to show nothing is changed.
const ARABIC = 'نَصٌّ تَجْرِيبِيٌّ  لِلِاخْتِبَارِ'

let wrapper
let observers

class FakeObserver {
  constructor(callback, options) {
    this.callback = callback
    this.options = options
    this.seen = []
    this.live = true
    observers.push(this)
  }

  observe(el) { this.seen.push(el) }
  disconnect() { this.live = false }
  show(...verses) {
    this.callback(this.seen.map(target => ({
      target,
      isIntersecting: verses.includes(Number(target.dataset.verse)),
    })))
  }
}

const makeAyahs = (count, arabic = ARABIC) => Array.from({ length: count }, (_, i) => ({
  verse: i + 1,
  arabic,
  words: splitAyahWords(arabic),
  translation: `English meaning ${i + 1}`,
}))

/** The parts of the quranReader bag the rows use, shaped as the composables make them. */
function makeBag({ count = 3, arabic } = {}) {
  const modes = reactive({ ...modesForExperience('read') })
  const translationLang = ref('en')
  const tafsirMap = ref({})
  const inflight = reactive(new Set())
  const selectedChapter = ref(2)
  const key = verse => tafsirCacheKey(selectedChapter.value, verse)
  return {
    locale: ref('en'),
    modes,
    experience: ref('read'),
    translationLang,
    showTranslation: computed(() => Boolean(modes.translation) && translationLang.value !== 'none'),
    optionsOpen: ref(false),
    selectedChapter,
    ayahs: ref(makeAyahs(count, arabic)),
    playingVerse: ref(null),
    quranArSize: ref(1),
    tafsirName: ref("Al-Sa'di"),
    tafsirMap,
    tafsirText: verse => tafsirMap.value[key(verse)] || '',
    tafsirIsLoading: verse => inflight.has(key(verse)),
    inflight,
    loadTafsir: vi.fn(),
    wordClass: (verse, word) => `w-${verse}-${word}`,
    playVerse: vi.fn(),
    copyShare: vi.fn(),
  }
}

const List = {
  components: { AyahRow },
  setup() {
    const list = ref(null)
    const { ayahs, playingVerse } = inject('quranReader')
    useVisibleTafsir(list)
    return { list, ayahs, playingVerse }
  },
  template: `
    <ol ref="list">
      <AyahRow v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" :current="playingVerse === ayah.verse" />
    </ol>`,
}

function mountList(bag = makeBag()) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  wrapper = mount(List, {
    attachTo: document.body,
    global: { plugins: [i18n], provide: { quranReader: bag } },
  })
  return { bag, w: wrapper }
}

const row = (w, verse) => w.get(`#ayah-${verse}`)
const arabicOf = (w, verse) => row(w, verse).get('p.ayah-arabic').element.textContent
const numberButton = (w, verse) => row(w, verse).get('button[aria-haspopup="menu"]')
const items = (w, verse) => row(w, verse).findAll('[role="menuitem"]')
const openMenu = async (w, verse) => {
  await numberButton(w, verse).trigger('click')
  await nextTick()
}
const choose = async (w, verse, label) => {
  await openMenu(w, verse)
  await items(w, verse).find(i => i.text() === label).trigger('click')
}

beforeEach(() => {
  observers = []
  vi.stubGlobal('IntersectionObserver', FakeObserver)
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

describe('AyahRow', () => {
  it('shows the Arabic exactly as the source gives it', () => {
    const { w } = mountList()
    expect(arabicOf(w, 1)).toBe(ARABIC)
    expect(row(w, 1).get('p.ayah-arabic').attributes()).toMatchObject({ dir: 'rtl', lang: 'ar' })
  })

  it('puts the translation left to right, with the number at its side', () => {
    const { w } = mountList()
    const translation = row(w, 2).get('p.ayah-translation')
    expect(translation.text()).toBe('English meaning 2')
    expect(translation.attributes()).toMatchObject({ dir: 'ltr', lang: 'en' })
    const line = row(w, 2).get('[data-line]')
    expect(line.attributes('dir')).toBe('ltr')
    expect(line.classes()).not.toContain('flex-row-reverse')
  })

  it('with nothing beside the Arabic, drops the translation and moves the number to its start', async () => {
    const { bag, w } = mountList()
    bag.translationLang.value = 'none'
    bag.modes.translation = false
    await nextTick()
    expect(row(w, 1).find('p.ayah-translation').exists()).toBe(false)
    expect(row(w, 1).get('[data-line]').classes()).toContain('flex-row-reverse')
    expect(arabicOf(w, 1)).toBe(ARABIC)
  })

  it('marks only the current row', async () => {
    const { bag, w } = mountList()
    bag.playingVerse.value = 2
    await nextTick()
    expect(row(w, 2).attributes('aria-current')).toBe('true')
    expect(row(w, 2).classes()).toContain('bg-now')
    expect(row(w, 1).attributes('aria-current')).toBeUndefined()
    expect(row(w, 1).classes()).not.toContain('bg-now')
  })

  it('follows the reader text size, and knows when settings are open', async () => {
    const { bag, w } = mountList()
    const step = () => row(w, 1).element.style.getPropertyValue('--step')
    expect(step()).toBe('0rem')
    bag.quranArSize.value = 0
    await nextTick()
    expect(step()).toBe('-0.25rem')
    bag.quranArSize.value = 2
    await nextTick()
    expect(step()).toBe('0.375rem')
    expect(row(w, 1).classes()).not.toContain('ayah-row--narrow')
    bag.optionsOpen.value = true
    await nextTick()
    expect(row(w, 1).classes()).toContain('ayah-row--narrow')
  })

  it('opens a menu of four actions from the number', async () => {
    const { bag, w } = mountList()
    expect(numberButton(w, 2).attributes('aria-label')).toBe('Ayah 2 actions')
    await openMenu(w, 2)
    expect(items(w, 2).map(i => i.text())).toEqual([
      'Play from ayah 2', 'Play only this ayah', 'Read tafsir', 'Share',
    ])
    expect(numberButton(w, 2).attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(items(w, 2)[0].element)

    await items(w, 2)[0].trigger('click')
    expect(bag.playVerse).toHaveBeenLastCalledWith(2, { queue: true })
    expect(bag.modes.player).toBe(true)
    expect(row(w, 2).find('[role="menu"]').exists()).toBe(false)

    await choose(w, 2, 'Play only this ayah')
    expect(bag.playVerse).toHaveBeenLastCalledWith(2, { queue: false })

    await choose(w, 2, 'Share')
    expect(bag.copyShare).toHaveBeenCalledWith(2)

    await choose(w, 2, 'Read tafsir')
    expect(bag.loadTafsir).toHaveBeenCalledWith(2)
    expect(row(w, 2).find('[data-tafsir]').exists()).toBe(true)
    await choose(w, 2, 'Hide tafsir')
    expect(row(w, 2).find('[data-tafsir]').exists()).toBe(false)
  })

  it('moves through the menu with the arrows, and Escape gives the focus back', async () => {
    const { w } = mountList()
    await openMenu(w, 1)
    const press = async (key) => {
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextTick()
    }
    await press('ArrowDown')
    expect(document.activeElement).toBe(items(w, 1)[1].element)
    await press('ArrowUp')
    await press('ArrowUp')
    expect(document.activeElement).toBe(items(w, 1)[3].element)
    await press('Escape')
    expect(row(w, 1).find('[role="menu"]').exists()).toBe(false)
    expect(document.activeElement).toBe(numberButton(w, 1).element)
  })

  it('closes the menu on a press outside the row', async () => {
    const { w } = mountList()
    await openMenu(w, 1)
    row(w, 2).element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    expect(row(w, 1).find('[role="menu"]').exists()).toBe(false)
  })

  it('highlights words while its ayah is recited', async () => {
    const { bag, w } = mountList()
    bag.modes.player = true
    bag.modes.wordSync = true
    bag.playingVerse.value = 1
    await nextTick()
    const words = row(w, 1).findAll('.quran-word')
    expect(words.map(s => s.element.textContent.trim())).toEqual(splitAyahWords(ARABIC))
    expect(words[1].classes()).toContain('w-1-2')
    expect(row(w, 2).find('.quran-word').exists()).toBe(false)
    bag.modes.wordSync = false
    await nextTick()
    expect(arabicOf(w, 1)).toBe(ARABIC)
  })
})

describe('Tafsir under the rows', () => {
  it('asks only for the rows near the screen', async () => {
    const { bag, w } = mountList(makeBag({ count: 286 }))
    expect(observers).toHaveLength(0)
    bag.modes.tafsir = true
    await nextTick()
    expect(w.findAll('[data-tafsir]')).toHaveLength(286)
    const observer = observers.at(-1)
    expect(observer.options.rootMargin).toBe('400px 0px')
    expect(observer.seen).toHaveLength(286)
    expect(bag.loadTafsir).not.toHaveBeenCalled()
    observer.show(1, 2, 3)
    expect(bag.loadTafsir.mock.calls).toEqual([[1], [2], [3]])
  })

  it('watches the new rows of the next surah, and stops when Tafsir goes off', async () => {
    const { bag } = mountList()
    bag.modes.tafsir = true
    await nextTick()
    bag.selectedChapter.value = 3
    bag.ayahs.value = makeAyahs(5)
    await nextTick()
    expect(observers[0].live).toBe(false)
    expect(observers.at(-1).seen).toHaveLength(5)
    bag.modes.tafsir = false
    await nextTick()
    expect(observers.every(o => !o.live)).toBe(true)
  })

  it('stops watching when the list goes away', async () => {
    const bag = makeBag()
    bag.modes.tafsir = true
    mountList(bag)
    await nextTick()
    wrapper.unmount()
    wrapper = null
    expect(observers.length).toBeGreaterThan(0)
    expect(observers.every(o => !o.live)).toBe(true)
  })

  it('shows loading, then the text, then says when there is none', async () => {
    const { bag, w } = mountList()
    bag.modes.tafsir = true
    await nextTick()
    const box = () => row(w, 1).get('[data-tafsir]')
    // Not asked for yet: neither a loader nor an error.
    expect(box().find('[role="status"]').exists()).toBe(false)
    expect(box().text()).not.toContain('Could not load')
    bag.inflight.add('2:1')
    await nextTick()
    expect(box().find('[role="status"]').exists()).toBe(true)
    bag.inflight.delete('2:1')
    bag.tafsirMap.value = { '2:1': 'نَصٌّ', '2:2': '' }
    await nextTick()
    expect(box().get('p[lang="ar"]').text()).toBe('نَصٌّ')
    expect(row(w, 2).get('[data-tafsir]').text()).toContain('Could not load tafsir.')
  })

  it('forgets a single opened Tafsir when the surah changes', async () => {
    const { bag, w } = mountList()
    await choose(w, 1, 'Read tafsir')
    expect(row(w, 1).find('[data-tafsir]').exists()).toBe(true)
    bag.selectedChapter.value = 3
    await nextTick()
    expect(row(w, 1).find('[data-tafsir]').exists()).toBe(false)
  })
})
