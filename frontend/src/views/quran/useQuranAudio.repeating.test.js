// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { computed, reactive, ref } from 'vue'
import { quranApi } from '@/api/quran'
import { useQuranAudio } from './useQuranAudio'

let wrapper = null

function makeAudioEl() {
  const listeners = {}
  return {
    src: '',
    currentTime: 0,
    duration: 120,
    playbackRate: 1,
    preservesPitch: true,
    pause: vi.fn(),
    play: vi.fn(() => Promise.resolve()),
    load: vi.fn(() => {
      for (const fn of listeners.loadedmetadata || []) fn()
    }),
    removeAttribute: vi.fn(function removeAttribute() { this.src = '' }),
    addEventListener: vi.fn((name, fn) => {
      ;(listeners[name] ||= []).push(fn)
    }),
    removeEventListener: vi.fn((name, fn) => {
      listeners[name] = (listeners[name] || []).filter(f => f !== fn)
    }),
  }
}

function setupAudio(overrides = {}) {
  const audioEl = ref(makeAudioEl())
  const ayahs = ref([1, 2, 3, 4, 5, 6].map(verse => ({ verse, arabic: 'آية' })))
  const q = {
    t: (key) => key,
    locale: ref('en'),
    modes: reactive({ tafsir: false, player: true, wordSync: false }),
    experience: ref('listen'),
    reciterId: ref('2'),
    audioEl,
    playingVerse: ref(null),
    activeWordIndex: ref(null),
    isPlaying: ref(false),
    queueMode: ref(false),
    audioError: ref(''),
    timingError: ref(''),
    chapterTiming: ref(null),
    usingChapterAudio: ref(false),
    tafsirMap: ref({}),
    tafsirLoadingKey: ref(null),
    tafsirName: ref("Al-Sa'di"),
    selectedChapter: ref(1),
    activeSurah: ref({ chapter: 1, name: 'Al-Fatihah', englishname: 'Al-Fatihah' }),
    ayahs,
    route: reactive({ query: {} }),
    syncShareQuery: vi.fn(),
    practicePhase: ref('idle'),
    practiceError: ref(''),
    practiceWrongWords: ref([]),
    practiceHeardWords: ref([]),
    practiceSpokenWord: ref(null),
    practiceSpeaking: ref(false),
    spanPauseAtMs: ref(null),
    practiceBlocksNav: ref(false),
    canAdvancePractice: ref(true),
    canRecordPractice: ref(true),
    practiceStatusText: ref(''),
    clearPracticeTimers: vi.fn(),
    onPracticeListenFinished: vi.fn(),
    replayCurrentForPractice: vi.fn(),
    togglePracticeRecord: vi.fn(),
    stopPracticeLevelMeter: vi.fn(),
    stopPracticeSpeechRec: vi.fn(),
    ...overrides,
  }
  q.activeReciter = computed(() => ({ id: q.reciterId.value, label: 'Test Reciter', labelAr: 'قارئ', wordSyncId: 2 }))
  let api
  wrapper = mount({
    setup() {
      api = useQuranAudio(q)
      return () => null
    },
  })
  return { q, api, el: audioEl.value }
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.useRealTimers()
  vi.restoreAllMocks()
  globalThis.localStorage?.clear?.()
})

describe('useQuranAudio repeat, speed, sleep and seek API', () => {
  it('exposes the new API with repeat off by default and validates speed/sleep', () => {
    const { api } = setupAudio()
    expect(api.repeatMode.value).toBe('off')
    for (const fn of ['setRepeatMode', 'setAbRange', 'setSpeed', 'setSleep', 'seekProgress', 'setAbMarker', 'cycleSleep']) {
      expect(typeof api[fn]).toBe('function')
    }
    expect(api.canSeekProgress.value).toBe(false)

    api.setSpeed(1.5)
    expect(api.playbackSpeed.value).toBe(1.5)
    api.setSpeed(7)
    expect(api.playbackSpeed.value).toBe(1.5)

    vi.useFakeTimers()
    api.setSleep(15)
    expect(api.sleepMinutes.value).toBe(15)
    api.setSleep(99)
    expect(api.sleepMinutes.value).toBe(15)
    api.setSleep(0)
    expect(api.sleepMinutes.value).toBe(0)
  })

  it('setSleep(15) stops playback after the timeout and SleepOff cancels it', () => {
    vi.useFakeTimers()
    const { api, el } = setupAudio()
    api.setSleep(15)
    vi.advanceTimersByTime(14 * 60 * 1000)
    expect(el.pause).not.toHaveBeenCalled()
    api.setSleep(0)
    vi.advanceTimersByTime(30 * 60 * 1000)
    expect(el.pause).not.toHaveBeenCalled()

    api.setSleep(15)
    vi.advanceTimersByTime(15 * 60 * 1000)
    expect(el.pause).toHaveBeenCalled()
    expect(api.sleepMinutes.value).toBe(0)
  })

  it('setAbRange bounds and sorts markers, sets range mode, and mode switches clear A–B', () => {
    const { q, api } = setupAudio()
    api.setAbRange(2, 5)
    expect(api.repeatMode.value).toBe('range')
    expect(api.abLoop.start).toBe(2)
    expect(api.abLoop.end).toBe(5)
    expect(q.queueMode.value).toBe(true)

    api.setAbRange(6, 99)
    expect(api.abLoop.start).toBe(6)
    expect(api.abLoop.end).toBe(6)

    api.setAbRange(99, 50)
    expect(api.abLoop.start).toBe(6)
    expect(api.abLoop.end).toBe(6)

    api.setAbRange(5, 2)
    expect(api.abLoop.start).toBe(2)
    expect(api.abLoop.end).toBe(5)

    api.setRepeatMode('off')
    expect(api.repeatMode.value).toBe('off')
    expect(api.abLoop.start).toBeNull()
    expect(api.abLoop.end).toBeNull()

    api.setAbRange(2, 4)
    api.setRepeatMode('ayah')
    expect(api.abLoop.start).toBeNull()
    expect(api.abLoop.end).toBeNull()

    api.setAbRange(2, 4)
    api.setRepeatMode('surah')
    expect(api.abLoop.start).toBeNull()
    expect(api.abLoop.end).toBeNull()
  })

  it('setRepeatMode("range") auto-picks a bounded default window near the current verse', () => {
    const { q, api } = setupAudio()
    q.playingVerse.value = 5
    api.setRepeatMode('range')
    expect(api.repeatMode.value).toBe('range')
    expect(api.abLoop.start).toBe(5)
    expect(api.abLoop.end).toBe(6)
  })

  it('seekProgress scrubs chapter segment positions and degrades safely when unseekable', () => {
    const { q, api, el } = setupAudio()
    q.playingVerse.value = 1
    q.usingChapterAudio.value = true
    q.chapterTiming.value = {
      verses: [
        { verse: 1, timestampFrom: 10000, timestampTo: 30000, segments: [{ wordIndex: 1, startMs: 10000 }] },
        { verse: 2, timestampFrom: 30000, timestampTo: 50000 },
      ],
    }
    api.seekProgress(50)
    expect(api.canSeekProgress.value).toBe(true)
    expect(el.currentTime).toBeCloseTo(20, 4)
    expect(api.progressPct.value).toBeCloseTo(50, 4)

    api.seekProgress(100)
    expect(el.currentTime).toBeGreaterThan(20)
    expect(el.currentTime).toBeLessThan(30)
    expect(el.pause).not.toHaveBeenCalled()

    const prev = el.currentTime
    api.seekProgress(Number.NaN)
    expect(el.currentTime).toBe(prev)

    q.experience.value = 'practice'
    expect(api.canSeekProgress.value).toBe(false)
    api.seekProgress(10)
    expect(el.currentTime).toBe(prev)
  })

  it('non-segment native audio seek uses duration bounds', () => {
    const { q, api, el } = setupAudio()
    q.playingVerse.value = 2
    el.src = 'https://example.test/001002.mp3'
    el.duration = 40
    api.seekProgress(25)
    expect(el.currentTime).toBeCloseTo(10, 4)
    expect(api.progressPct.value).toBeCloseTo(25, 4)
  })

  function prepareSegmentChapter(q, el) {
    q.playingVerse.value = 1
    q.usingChapterAudio.value = true
    q.queueMode.value = false
    q.isPlaying.value = true
    q.chapterTiming.value = {
      chapter: 1,
      verses: [
        { verse: 1, timestampFrom: 10000, timestampTo: 30000, segments: [{ wordIndex: 1, startMs: 10000 }] },
        { verse: 2, timestampFrom: 30000, timestampTo: 50000 },
      ],
    }
    el.currentTime = 29970 / 1000
  }

  it('onTimeUpdate loops a single ayah in ayah mode but pauses at end in off mode', () => {
    const { q, api, el } = setupAudio()
    prepareSegmentChapter(q, el)

    expect(api.repeatMode.value).toBe('off')
    api.onTimeUpdate()
    expect(el.pause).toHaveBeenCalledTimes(1)
    expect(q.isPlaying.value).toBe(false)
    expect(q.onPracticeListenFinished).toHaveBeenCalledTimes(1)

    el.pause.mockClear()
    el.play.mockClear()
    q.onPracticeListenFinished.mockClear()
    q.isPlaying.value = true
    el.currentTime = 29970 / 1000
    api.setRepeatMode('ayah')
    api.onTimeUpdate()
    expect(el.pause).not.toHaveBeenCalled()
    expect(el.play).toHaveBeenCalledTimes(1)
    expect(el.currentTime).toBeCloseTo(10, 3)
    expect(q.isPlaying.value).toBe(true)
    expect(api.progressPct.value).toBeLessThan(1)
    expect(q.onPracticeListenFinished).not.toHaveBeenCalled()
  })

  it('never applies global repeat settings in practice experience', () => {
    const { q, api, el } = setupAudio()
    q.experience.value = 'practice'
    prepareSegmentChapter(q, el)
    api.setRepeatMode('ayah')
    expect(api.repeatMode.value).toBe('ayah')

    api.onTimeUpdate()
    expect(el.play).not.toHaveBeenCalled()
    expect(el.pause).toHaveBeenCalledTimes(1)
    expect(q.isPlaying.value).toBe(false)
    expect(q.onPracticeListenFinished).toHaveBeenCalledTimes(1)
  })
})

describe('useQuranAudio concurrent Tafsir loading', () => {
  it('tracks parallel in-flight verses independently with inflight dedup', async () => {
    const deferreds = new Map()
    const spy = vi.spyOn(quranApi, 'getTafsir').mockImplementation((chapter, verse) => new Promise((resolve, reject) => {
      deferreds.set(`${chapter}:${verse}`, { resolve, reject })
    }))
    const { q, api } = setupAudio()

    const p1 = api.loadTafsir(1)
    const p2 = api.loadTafsir(2)
    const p1Dup = api.loadTafsir(1)
    expect(spy).toHaveBeenCalledTimes(2)
    expect(api.tafsirIsLoading(1)).toBe(true)
    expect(api.tafsirIsLoading(2)).toBe(true)
    expect(api.tafsirText(1)).toBe('')

    deferreds.get('1:1').resolve({ name: "Al-Sa'di", text: 'Tafsir one' })
    await p1
    expect(api.tafsirIsLoading(1)).toBe(false)
    expect(api.tafsirText(1)).toBe('Tafsir one')
    expect(api.tafsirIsLoading(2)).toBe(true)

    deferreds.get('1:2').resolve({ name: "Al-Sa'di", text: 'Tafsir two' })
    await p2
    await p1Dup
    expect(api.tafsirIsLoading(2)).toBe(false)
    expect(api.tafsirText(2)).toBe('Tafsir two')
    expect(q.tafsirLoadingKey.value).toBeNull()
  })

  it('clears inflight state on failure and drops results for stale chapters', async () => {
    let rejectOne
    let resolveTwo
    vi.spyOn(quranApi, 'getTafsir')
      .mockImplementationOnce(() => new Promise((_, reject) => { rejectOne = reject }))
      .mockImplementationOnce(() => new Promise((resolve) => { resolveTwo = resolve }))

    const { q, api } = setupAudio()
    const p1 = api.loadTafsir(1)
    const p2 = api.loadTafsir(2)
    expect(api.tafsirIsLoading(1)).toBe(true)
    expect(api.tafsirIsLoading(2)).toBe(true)

    rejectOne(new Error('network down'))
    await p1
    expect(api.tafsirIsLoading(1)).toBe(false)
    expect(api.tafsirText(1)).toBe('quran.tafsir.error')

    q.selectedChapter.value = 2
    resolveTwo({ name: "Al-Sa'di", text: 'Should not land' })
    await p2
    expect(api.tafsirIsLoading(2)).toBe(false)
    expect(api.tafsirText(2)).toBe('')
    expect(q.tafsirMap.value['1:2']).toBeUndefined()
  })
})
