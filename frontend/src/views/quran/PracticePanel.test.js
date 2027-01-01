// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { computed, nextTick, reactive, ref } from 'vue'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import { useAuthStore } from '@/stores/auth'
import PracticePanel from './PracticePanel.vue'
import { useQuranPractice } from './useQuranPractice'

let storeMap = new Map()

function makePracticeBag(overrides = {}) {
  const experience = ref('practice')
  const practicePhase = ref('listening')
  const bag = {
    t: (k) => k,
    experience,
    audioEl: ref(null),
    playingVerse: ref(3),
    activeWordIndex: ref(null),
    isPlaying: ref(false),
    chapterTiming: ref(null),
    usingChapterAudio: ref(false),
    selectedChapter: ref(2),
    ayahs: ref([{ verse: 3, arabic: 'سَمِعَ', words: ['سَمِعَ'] }]),
    applyPlaybackRate: vi.fn(),
    playVerse: vi.fn(),
    ...overrides,
  }
  return { bag, practicePhase }
}

describe('useQuranPractice auto-mic opt-in', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    storeMap = new Map()
    vi.stubGlobal('localStorage', {
      getItem: (k) => storeMap.get(k) ?? null,
      setItem: (k, v) => storeMap.set(k, String(v)),
      removeItem: (k) => storeMap.delete(k),
    })
    const getUserMedia = vi.fn().mockRejectedValue(new Error('no mic in test'))
    Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } })
    vi.stubGlobal('MediaRecorder', { isTypeSupported: () => false })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('keeps auto-mic off by default and opens mic automatically only after opt-in', async () => {
    const { bag } = makePracticeBag()
    const p = useQuranPractice(bag)
    expect(p.practiceAutoMic.value).toBe(false)

    // Model listening finished → awaiting_repeat without any mic prompt by default.
    p.practicePhase.value = 'listening'
    p.onPracticeListenFinished()
    expect(p.practicePhase.value).toBe('awaiting_repeat')
    await vi.advanceTimersByTimeAsync(500)
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()

    // Opt in: next repeat schedules and opens the microphone.
    p.setPracticeAutoMic(true)
    expect(p.practiceAutoMic.value).toBe(true)
    expect(localStorage.getItem('athar-practice-automic')).toBe('true')
    bag.playingVerse.value = 3
    p.practicePhase.value = 'listening'
    p.onPracticeListenFinished()
    await vi.advanceTimersByTimeAsync(400)
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
  })

  it('clears a pending auto-record timer as soon as auto-mic is switched off', async () => {
    const { bag } = makePracticeBag()
    const p = useQuranPractice(bag)
    p.setPracticeAutoMic(true)
    p.practicePhase.value = 'listening'
    p.onPracticeListenFinished()
    p.setPracticeAutoMic(false)
    expect(localStorage.getItem('athar-practice-automic')).toBe('false')
    await vi.advanceTimersByTimeAsync(500)
    expect(navigator.mediaDevices.getUserMedia).not.toHaveBeenCalled()
  })
})

describe('PracticePanel', () => {
  it('focuses one target ayah and renders exactly one MemoriseOffer for cleared target only', async () => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
    const pinia = createPinia()
    setActivePinia(pinia)
    const auth = useAuthStore()
    auth.user = { id: 1, username: 'learner' }
    auth.token = 't'
    localStorage.setItem('access_token', 't')

    const ayahs = ref([1, 2, 3, 4, 5].map(verse => ({
      verse,
      arabic: `آية ${verse}`,
      words: [`آية`, `${verse}`],
      translation: `Meaning ${verse}`,
    })))
    const practicePhase = ref('idle')
    const practiceCleared = reactive({ '2:1': true, '2:2': true })
    const bag = {
      t: null,
      modes: { translation: false },
      translationLang: ref('en'),
      showTranslation: computed(() => false),
      selectedChapter: ref(2),
      ayahs,
      route: { query: { ayah: '3' } },
      playingVerse: ref(null),
      isPlaying: ref(false),
      playVerse: vi.fn(),
      practicePhase,
      practiceError: ref(''),
      practiceStatusText: computed(() => 'Idle'),
      practiceLevel: ref(0),
      practiceCleared,
      wordClass: () => '',
      togglePracticeRecord: vi.fn(),
      replayCurrentForPractice: vi.fn(),
      practiceAutoMic: ref(false),
      setPracticeAutoMic: vi.fn(),
      resetPracticeState: vi.fn(),
      tafsirText: () => '',
      tafsirIsLoading: () => false,
      tafsirName: ref("Al-Sa'di"),
      loadTafsir: vi.fn(),
      setTranslationLang: vi.fn(),
    }
    const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
    bag.t = i18n.global.t
    const wrapper = mount(PracticePanel, {
      global: {
        provide: { quranReader: bag },
        plugins: [i18n, pinia],
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Practice ayah 3')
    // Two earlier ayat are cleared, but the focused ayah (3) is not yet cleared → zero offers.
    expect(wrapper.findAllComponents({ name: 'MemoriseOffer' })).toHaveLength(0)

    practiceCleared['2:3'] = true
    await nextTick()
    expect(wrapper.findAllComponents({ name: 'MemoriseOffer' })).toHaveLength(1)
    expect(wrapper.find('footer [aria-pressed]').attributes('aria-pressed')).toBe('false')
  })
})
