// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, ref, reactive } from 'vue'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import { modesForExperience } from '@/api/quran'
import LargeAudioPlayer from './LargeAudioPlayer.vue'

let wrapper

function makeBag(experience = 'learn') {
  const modes = reactive({ ...modesForExperience(experience) })
  const bag = {
    t: null,
    locale: ref('en'),
    modes,
    experience: ref(experience),
    playingVerse: ref(null),
    isPlaying: ref(false),
    ayahs: ref(Array.from({ length: 7 }, (_, i) => ({ verse: i + 1 }))),
    reciterId: ref('Alafasy_128kbps'),
    progressPct: ref(0),
    playbackSpeed: ref(1),
    abLoop: reactive({ start: null, end: null }),
    stickyTitle: computed(() => 'Al-Faatiha'),
    dockSubtitle: computed(() => "Mishary Rashid Alafasy"),
    abLabel: computed(() => 'A–B repeat'),
    sleepLabel: computed(() => en.quran.sleepOff),
    cycleSpeed: vi.fn(),
    cycleSleep: vi.fn(),
    setAbMarker: vi.fn(),
    toggleStickyPlay: vi.fn(),
    stepAyah: vi.fn(),
    toggleMode: vi.fn((key) => { modes[key] = !modes[key] }),
    tafsirText: () => '',
    tafsirIsLoading: () => false,
    tafsirName: ref("Al-Sa'di"),
    loadTafsir: vi.fn(),
    copyShare: vi.fn(),
    stepQuranSize: vi.fn(),
  }
  return bag
}

async function mountHub(bag) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  bag.t = i18n.global.t
  wrapper = mount(LargeAudioPlayer, {
    global: { plugins: [i18n], provide: { quranReader: bag } },
  })
  return wrapper
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
})

describe('LargeAudioPlayer hub', () => {
  it('starts with Tafsir OFF in both Learning and Listening presets and puts toggles inside player', async () => {
    for (const exp of ['learn', 'listen']) {
      expect(modesForExperience(exp).tafsir).toBe(false)
      const bag = makeBag(exp)
      await mountHub(bag)
      const tafsirBtn = [...wrapper.findAll('button')].find(b => b.text() === 'Tafsir')
      expect(tafsirBtn).toBeTruthy()
      expect(tafsirBtn.attributes('aria-pressed')).toBe('false')
      await tafsirBtn.trigger('click')
      expect(bag.toggleMode).toHaveBeenCalledWith('tafsir')
      expect(bag.modes.tafsir).toBe(true)
      expect(tafsirBtn.attributes('aria-pressed')).toBe('true')
      wrapper.unmount()
    }
  })

  it('keeps play/reciter/speed/word-highlight/A-B/sleep inside one large player and supports collapse to mini-bar', async () => {
    const bag = makeBag('listen')
    await mountHub(bag)

    const hub = wrapper.get('section[role="region"]')
    expect(hub.classes()).toContain('rounded-[20px]')
    expect(hub.find('select#quran-reciter').exists()).toBe(true)
    expect(hub.find('.speed-pill').exists()).toBe(true)
    for (const label of ['Tafsir', 'Word highlight']) {
      expect(wrapper.text()).toContain(label)
    }
    expect(wrapper.findAll('button').some(b => b.text().includes('A–B'))).toBe(true)
    expect(wrapper.findAll('button').some(b => b.text().includes('Sleep'))).toBe(true)

    await wrapper.find('button[aria-label="Play surah"]').trigger('click')
    expect(bag.toggleStickyPlay).toHaveBeenCalledTimes(1)

    // Collapse button falls back to a compact floating bar with Expand control (not leaked on page).
    await wrapper.find('button[aria-label="Collapse player"]').trigger('click')
    expect(wrapper.get('section[role="region"]').classes()).toContain('fixed')
    expect(wrapper.find('select#quran-reciter').exists()).toBe(false)
    await wrapper.find('button[aria-label="Expand player"]').trigger('click')
    expect(wrapper.get('section[role="region"]').classes()).toContain('rounded-[20px]')
    expect(wrapper.find('select#quran-reciter').exists()).toBe(true)
    expect(hub.findAll('.player-verse').length).toBe(7) // verses live INSIDE the large player pane
  })
})
