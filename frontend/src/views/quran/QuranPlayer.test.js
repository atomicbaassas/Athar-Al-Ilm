// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { computed, h, nextTick, reactive, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import { QURAN_RECITERS } from '@/api/quran'
import QuranPlayer from './QuranPlayer.vue'
import RecitationProgress from './RecitationProgress.vue'
import { playerState, setPlayerState } from './playerState'

// Placeholders, not Quran text. Ayah 282 of the second surah stands for a very long one.
const COUNTS = { 1: 7, 2: 286 }
const verses = (surah) => Object.fromEntries(Array.from({ length: COUNTS[surah] }, (_, i) => [i + 1, `نص تجريبي ${i + 1}`]))
const ar2 = { ...verses(2), 282: 'نص تجريبي '.repeat(40).trim() }

let wrapper

function makeBag(surah, verse, count = COUNTS[surah]) {
  const text = surah === 2 ? ar2 : verses(1)
  const modes = reactive({ player: true, tafsir: false, wordSync: false })
  const bag = {
    modes,
    selectedChapter: ref(surah),
    activeSurah: ref({ name: 'Test surah', arabicname: 'سورة' }),
    ayahs: ref(Array.from({ length: count }, (_, i) => ({ verse: i + 1, arabic: text[i + 1] || 'نص', words: [], translation: `Meaning ${i + 1}` }))),
    ayahLoading: ref(false),
    playingVerse: ref(verse),
    isPlaying: ref(verse != null),
    queueMode: ref(true),
    progressPct: ref(40),
    playbackSpeed: ref(1),
    quranArSize: ref(1),
    repeatMode: ref('off'),
    abLoop: reactive({ start: null, end: null }),
    reciterId: ref('Alafasy_128kbps'),
    translationLang: ref('en'),
    showTranslation: computed(() => true),
    audioError: ref(''),
    translationError: ref(''),
    toggleStickyPlay: vi.fn(),
    stepAyah: vi.fn(),
    playVerse: vi.fn(),
    seekProgress: vi.fn(),
    cycleSpeed: vi.fn(),
    setRepeatMode: vi.fn((mode) => { bag.repeatMode.value = mode }),
    copyShare: vi.fn(),
    syncShareQuery: vi.fn(),
    tafsirText: vi.fn(() => ''),
    loadTafsir: vi.fn(),
  }
  return bag
}

function mountWith(component, bag, attrs) {
  wrapper = mount(component, {
    attachTo: document.body,
    attrs,
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      provide: { quranReader: bag },
    },
  })
  return wrapper
}

/** The page's one audio element beside the player, as QuranView has it. */
async function playing(surah, verse, attrs) {
  const bag = makeBag(surah, verse)
  const Page = { setup: (_, { attrs: passed }) => () => [h('audio'), h(QuranPlayer, passed)] }
  const w = mountWith(Page, bag, attrs)
  const audio = w.get('audio').element
  audio.pause = vi.fn()
  await flushPromises()
  return { w, audio, bag }
}

const body = () => new DOMWrapper(document.body)

async function openPlayerAt(surah, verse) {
  await playing(surah, verse)
  setPlayerState('open')
  await flushPromises()
  return body()
}

async function press(key) {
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  await flushPromises()
}

const progressFor = async (count) => mountWith(RecitationProgress, makeBag(2, 3, count))

const button = (label) => document.querySelector(`button[aria-label="${label}"]`)

beforeEach(() => {
  setPlayerState('normal')
  sessionStorage.clear()
})
afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

describe('QuranPlayer', () => {
  test('one audio element keeps playing through every state', async () => {
    const { w, audio } = await playing(1, 5)
    for (const s of ['hidden', 'normal', 'open', 'normal']) {
      setPlayerState(s)
      await nextTick()
    }
    expect(audio.pause).not.toHaveBeenCalled()
    expect(w.findAll('audio')).toHaveLength(1)
    expect(document.querySelectorAll('audio')).toHaveLength(1)
  })

  test('Escape returns to the state it was opened from', async () => {
    await playing(1, 5)
    setPlayerState('hidden')
    setPlayerState('open')
    await flushPromises()
    await press('Escape')
    expect(playerState.value).toBe('hidden')
  })

  test('segments up to 20 ayat, one line above', async () => {
    expect((await progressFor(7)).findAll('[data-segment]')).toHaveLength(7)
    wrapper.unmount()
    expect((await progressFor(286)).findAll('[data-segment]')).toHaveLength(0)
  })

  test('a long ayah scrolls inside a plain frame', async () => {
    const w = await openPlayerAt(2, 282)
    expect(w.get('[data-frame]').attributes('data-frame')).toBe('long')
    expect(w.find('[data-neighbour]').exists()).toBe(false)
    expect(w.get('[data-arabic]').text()).toBe(ar2[282])
  })

  test('the first and last ayah have no missing neighbour', async () => {
    expect((await openPlayerAt(1, 1)).findAll('[data-neighbour]')).toHaveLength(1)
    wrapper.unmount()
    setPlayerState('normal')
    expect((await openPlayerAt(1, 7)).findAll('[data-neighbour]')).toHaveLength(1)
  })

  it('uses the long frame when Tafsir is on, and asks for the Tafsir of that ayah', async () => {
    const { bag } = await playing(1, 5)
    bag.modes.tafsir = true
    setPlayerState('open')
    await flushPromises()
    expect(body().get('[data-frame]').attributes('data-frame')).toBe('long')
    expect(bag.loadTafsir).toHaveBeenCalledWith(5)
  })

  it('returns to the button that opened it and takes the page behind out of reach', async () => {
    document.body.innerHTML = '<div id="athar-app"><header></header><main></main><nav></nav><div id="popups"></div></div>'
    const main = document.querySelector('main')
    wrapper = mount(QuranPlayer, {
      attachTo: main,
      global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })], provide: { quranReader: makeBag(1, 5) } },
    })
    const opener = button('Open player')
    opener.focus()
    opener.click()
    await flushPromises()
    const dialog = document.querySelector('[role="dialog"]')
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(document.activeElement).toBe(dialog)
    expect(main.inert).toBe(true)
    expect(document.querySelector('#popups').inert).toBeFalsy()
    button('Close player').click()
    await flushPromises()
    expect(main.inert).toBe(false)
    expect(document.activeElement).toBe(opener)
    expect(playerState.value).toBe('normal')
  })

  it('changes the reciter and marks the word being recited in the open player', async () => {
    const { bag } = await playing(1, 5)
    bag.ayahs.value = bag.ayahs.value.map(a => ({ ...a, words: ['نص', 'تجريبي'] }))
    bag.modes.wordSync = true
    bag.wordClass = (verse, word) => (word === 2 ? 'current-word' : '')
    setPlayerState('open')
    await flushPromises()
    expect(body().get('.current-word').text()).toBe('تجريبي')
    await body().get('.player-open [data-reciter]').trigger('click')
    const sheet = () => body().findAll('[role="dialog"]').find(d => d.find('input[type="search"]').exists())
    await sheet().get('input[type="search"]').setValue('husary')
    expect(sheet().findAll('li').map(li => li.text())).toEqual(['Mahmoud Khalil Al-Husary', 'Al-Husary (Muallim)'])
    await sheet().get('li button').trigger('click')
    expect(bag.reciterId.value).toBe('Husary_128kbps')
    expect(sheet()).toBeUndefined()
    expect(playerState.value).toBe('open')
  })

  it('has the same controls in the bar and in the full-screen player', async () => {
    const { w } = await playing(1, 5)
    const names = (root) => [...root.querySelectorAll('.bar button')].map(b => b.getAttribute('aria-label')).filter(Boolean)
    const controls = ['Previous ayah', 'Pause', 'Next ayah', 'Repeat off', 'Playback speed 1×']
    expect(names(w.element.parentElement).slice(0, 5)).toEqual(controls)
    setPlayerState('open')
    await flushPromises()
    expect(names(document.querySelector('[role="dialog"]')).slice(0, 5)).toEqual(controls)
  })

  it('steps repeat through off, ayah and surah, and names a range set in settings', async () => {
    const { bag } = await playing(1, 5)
    for (const next of ['ayah', 'surah', 'off']) {
      document.querySelector('[data-repeat]').click()
      expect(bag.setRepeatMode).toHaveBeenLastCalledWith(next)
      await nextTick()
    }
    bag.repeatMode.value = 'range'
    Object.assign(bag.abLoop, { start: 2, end: 5 })
    await nextTick()
    expect(button('Range 2 to 5')).not.toBeNull()
    button('Range 2 to 5').click()
    expect(bag.setRepeatMode).toHaveBeenLastCalledWith('off')
  })

  it('works the recitation through the bag and asks its parent for settings', async () => {
    const onSettings = vi.fn()
    const { bag } = await playing(1, 5, { onSettings })
    button('Previous ayah').click()
    button('Next ayah').click()
    button('Pause').click()
    button('Reader settings').click()
    expect(bag.stepAyah.mock.calls).toEqual([[-1], [1]])
    expect(bag.toggleStickyPlay).toHaveBeenCalledTimes(1)
    expect(onSettings).toHaveBeenCalledTimes(1)
    const range = wrapper.get('input[type="range"]')
    expect(range.attributes('aria-label')).toBe('Position in this ayah')
    await range.setValue('70')
    expect(bag.seekProgress).toHaveBeenCalledWith(70)
  })

  it('has one size button that goes from the bar to the full screen, the line and back', async () => {
    await playing(1, 5)
    button('Open player').click()
    await flushPromises()
    expect(playerState.value).toBe('open')
    button('Hide player').click()
    await flushPromises()
    expect(playerState.value).toBe('hidden')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(document.body.textContent).toContain('Test surah, ayah 5 of 7')
    expect(wrapper.find('input[type="range"]').exists()).toBe(false)
    expect(document.activeElement).toBe(button('Show player'))
    button('Show player').click()
    await flushPromises()
    expect(playerState.value).toBe('normal')
    expect(document.activeElement).toBe(button('Open player'))
    expect(document.querySelectorAll('[data-size]')).toHaveLength(1)
  })

  it.each([['hidden', 'hidden'], ['open', 'normal'], ['sideways', 'normal']])('a saved %s comes back as %s', async (saved, back) => {
    sessionStorage.setItem('athar-quran-player', saved)
    vi.resetModules()
    const fresh = await import('./playerState')
    expect(fresh.playerState.value).toBe(back)
  })
})

it('offers every reciter in the open player, with word highlight on', async () => {
  const { bag } = await playing(1, 5)
  bag.modes.wordSync = true
  setPlayerState('open')
  await flushPromises()
  await body().get('.player-open [data-reciter]').trigger('click')
  expect(body().findAll('[role="dialog"] li button')).toHaveLength(QURAN_RECITERS.length)
  expect(body().get('[role="dialog"] [aria-current="true"]').text()).toBe('Mishary Rashid Alafasy')
})
