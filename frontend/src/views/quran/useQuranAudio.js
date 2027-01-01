import { computed, nextTick, onBeforeUnmount, reactive, ref, watch } from 'vue'
import { MEDIA_ARTWORK, setPositionStateSafe } from '@/utils/mediaArtwork'
import {
  QURAN_SLEEP_MINUTES,
  QURAN_SPEEDS,
  activeWordAt,
  ayahAudioUrl,
  getReciterById,
  loadSavedSpeed,
  quranApi,
  saveSpeed,
  tafsirCacheKey,
  wordSyncIdForReciter,
} from '@/api/quran'
import { savePosition } from '@/api/quranPosition'

/** Playback state shared by the reader composables; create it first. */
export function useQuranPlayback(q) {
  const { reciterId } = q

  const audioEl = ref(null)

  const playingVerse = ref(null)

  const activeWordIndex = ref(null)

  const isPlaying = ref(false)

  const queueMode = ref(false)

  const audioError = ref('')

  const timingError = ref('')

  const chapterTiming = ref(null)

  const usingChapterAudio = ref(false)

  const tafsirMap = ref({})

  const tafsirLoadingKey = ref(null)

  const tafsirName = ref("Al-Sa'di")

  const activeReciter = computed(() => getReciterById(reciterId.value))

  return {
    audioEl,
    playingVerse,
    activeWordIndex,
    isPlaying,
    queueMode,
    audioError,
    timingError,
    chapterTiming,
    usingChapterAudio,
    tafsirMap,
    tafsirLoadingKey,
    tafsirName,
    activeReciter,
  }
}

export function useQuranAudio(q) {
  const { t, locale, modes, experience, reciterId, audioEl, playingVerse, activeWordIndex, isPlaying, queueMode, audioError, timingError, chapterTiming, usingChapterAudio, tafsirMap, tafsirLoadingKey, tafsirName, activeReciter, selectedChapter, activeSurah, ayahs, syncShareQuery, practicePhase, practiceError, practiceWrongWords, practiceHeardWords, practiceSpokenWord, practiceSpeaking, spanPauseAtMs, practiceBlocksNav, canAdvancePractice, canRecordPractice, practiceStatusText, clearPracticeTimers, onPracticeListenFinished, replayCurrentForPractice, togglePracticeRecord, stopPracticeLevelMeter, stopPracticeSpeechRec } = q

  const playbackSpeed = ref(loadSavedSpeed())

  const progressPct = ref(0)

  const dockToolsOpen = ref(false)

  const abLoop = reactive({ start: null, end: null })

  const sleepMinutes = ref(0)

  let sleepTimer = null

  let playToken = 0

  function tafsirText(verse) {
    return tafsirMap.value[tafsirCacheKey(selectedChapter.value, verse)] || ''
  }

  function tafsirIsLoading(verse) {
    return tafsirLoadingKey.value === tafsirCacheKey(selectedChapter.value, verse)
  }

  const liveStatus = computed(() => {
    if (!isPlaying.value || !playingVerse.value) return ''
    return `${t('quran.nowPlaying')}: ${selectedChapter.value}:${playingVerse.value}`
  })

  /** Practice turn: center control is mic; otherwise play/pause. */
  const dockPrimaryIsMic = computed(() => (
    experience.value === 'practice'
    && playingVerse.value != null
    && !isPlaying.value
    && (practicePhase.value === 'awaiting_repeat' || practicePhase.value === 'recording')
  ))

  const dockPrimaryLabel = computed(() => {
    if (dockPrimaryIsMic.value) {
      return practicePhase.value === 'recording'
        ? t('quran.practice.stopRecord')
        : t('quran.practice.record')
    }
    if (isPlaying.value) return t('quran.pause')
    if (experience.value === 'practice') return t('quran.practice.replay')
    return t('quran.playSurah')
  })

  const dockPrimaryEnabled = computed(() => {
    if (!selectedChapter.value || !ayahs.value.length) return false
    if (practicePhase.value === 'checking') return false
    if (dockPrimaryIsMic.value) return canRecordPractice.value || practicePhase.value === 'recording'
    return practicePhase.value !== 'recording'
  })

  const surahPlaying = computed(() =>
    queueMode.value && isPlaying.value && playingVerse.value != null,
  )

  const stickyTitle = computed(() => {
    if (!activeSurah.value) return t('quran.pickSurah')
    const name = activeSurah.value.name || activeSurah.value.englishname
    if (playingVerse.value) {
      return `${name} · ${selectedChapter.value}:${playingVerse.value}`
    }
    return name
  })

  const stickySubtitle = computed(() => {
    const label = locale.value === 'ar' ? activeReciter.value.labelAr : activeReciter.value.label
    if (abLoop.start && abLoop.end) {
      return `${t('quran.abLoop')}: ${abLoop.start}–${abLoop.end}`
    }
    if (isPlaying.value) return `${t('quran.listen')} · ${label}`
    return label
  })

  /** One dock line: practice status/error, else reciter/loop. */
  const dockSubtitle = computed(() => {
    if (experience.value !== 'practice') return stickySubtitle.value
    if (practiceError.value) return practiceError.value
    return practiceStatusText.value
  })

  const abLabel = computed(() => {
    if (abLoop.start && abLoop.end) return `A–B ${abLoop.start}–${abLoop.end}`
    if (abLoop.start) return `A ${abLoop.start}`
    return 'A–B'
  })

  const sleepLabel = computed(() => {
    if (!sleepMinutes.value) return t('quran.sleepOff')
    return t('quran.sleepN', { n: sleepMinutes.value })
  })

  function setSpeed(rate) {
    if (!QURAN_SPEEDS.includes(rate)) return
    playbackSpeed.value = rate
    saveSpeed(rate)
    applyPlaybackRate()
  }

  function cycleSpeed() {
    const idx = QURAN_SPEEDS.indexOf(playbackSpeed.value)
    const next = QURAN_SPEEDS[(idx + 1) % QURAN_SPEEDS.length]
    setSpeed(next)
  }

  function applyPlaybackRate() {
    const el = audioEl.value
    if (!el) return
    el.playbackRate = playbackSpeed.value
    if ('preservesPitch' in el) el.preservesPitch = true
  }

  function onAudioPlay() {
    isPlaying.value = true
    applyPlaybackRate()
    updateMediaSession()
  }

  function stopAudio() {
    playToken += 1
    const el = audioEl.value
    if (el) {
      el.pause()
      el.removeAttribute('src')
      el.load()
    }
    playingVerse.value = null
    activeWordIndex.value = null
    isPlaying.value = false
    queueMode.value = false
    usingChapterAudio.value = false
    progressPct.value = 0
    spanPauseAtMs.value = null
  }

  async function scrollToVerse(verse) {
    await nextTick()
    const el = document.getElementById(`ayah-${verse}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  async function ensureChapterTiming() {
    if (!selectedChapter.value) return null
    const syncId = wordSyncIdForReciter(reciterId.value)
    if (
      chapterTiming.value?.chapter === selectedChapter.value
      && chapterTiming.value.reciterId === syncId
      && chapterTiming.value.audioUrl
    ) {
      return chapterTiming.value
    }
    timingError.value = ''
    try {
      const timing = await quranApi.getChapterTiming(selectedChapter.value, syncId)
      if (!timing.audioUrl || !timing.verses.length) {
        timingError.value = t('quran.modes.wordSyncUnavailable')
        return null
      }
      chapterTiming.value = { chapter: selectedChapter.value, reciterId: syncId, ...timing }
      return chapterTiming.value
    } catch {
      timingError.value = t('quran.modes.wordSyncUnavailable')
      return null
    }
  }

  async function playVerse(verse, { queue = false } = {}) {
    const el = audioEl.value
    if (!el || !selectedChapter.value || !modes.player) return
    const target = Number(verse)
    if (!ayahs.value.some(a => a.verse === target)) return
    const token = ++playToken
    const chapter = selectedChapter.value
    const exp = experience.value
    const stale = () => (
      token !== playToken
      || selectedChapter.value !== chapter
      || experience.value !== exp
      || !modes.player
    )
    // Practice never auto-queues forward — clear gate owns advance.
    const allowQueue = experience.value === 'practice' ? false : queue
    audioError.value = ''
    queueMode.value = allowQueue
    playingVerse.value = target
    activeWordIndex.value = null
    spanPauseAtMs.value = null
    if (experience.value === 'practice') {
      clearPracticeTimers()
      stopPracticeSpeechRec()
      stopPracticeLevelMeter()
      practicePhase.value = 'listening'
      practiceError.value = ''
      practiceHeardWords.value = []
      practiceSpokenWord.value = null
      practiceSpeaking.value = false
    }
    savePosition(selectedChapter.value, target)
    syncShareQuery(target)

    if (modes.wordSync || activeReciter.value.customTiming) {
      const timing = await ensureChapterTiming()
      if (stale()) return
      if (timing?.audioUrl) {
        const vt = timing.verses.find(v => v.verse === target)
        usingChapterAudio.value = true
        const needLoad = !el.src || !el.src.includes(timing.audioUrl.split('/').pop())
        if (needLoad) {
          el.src = timing.audioUrl
          await new Promise((resolve) => {
            const onMeta = () => {
              el.removeEventListener('loadedmetadata', onMeta)
              resolve()
            }
            el.addEventListener('loadedmetadata', onMeta)
            el.load()
          })
          if (stale()) return
        }
        if (vt) el.currentTime = Math.max(0, vt.timestampFrom / 1000)
        try {
          applyPlaybackRate()
          await el.play()
          if (stale()) return
          isPlaying.value = true
          scrollToVerse(target)
          if (modes.tafsir) loadTafsir(target)
          updateMediaSession()
        } catch {
          if (stale()) return
          isPlaying.value = false
          audioError.value = t('quran.audioError')
        }
        return
      }
      if (activeReciter.value.customTiming) {
        isPlaying.value = false
        audioError.value = t('quran.audioError')
        return
      }
      usingChapterAudio.value = false
    }

    usingChapterAudio.value = false
    el.src = ayahAudioUrl(selectedChapter.value, target, activeReciter.value)
    try {
      applyPlaybackRate()
      await el.play()
      if (stale()) return
      isPlaying.value = true
      scrollToVerse(target)
      if (modes.tafsir) loadTafsir(target)
      updateMediaSession()
    } catch {
      if (stale()) return
      isPlaying.value = false
      audioError.value = t('quran.audioError')
    }
  }

  function onTimeUpdate() {
    const el = audioEl.value
    if (!el) return

    if (usingChapterAudio.value && chapterTiming.value && playingVerse.value != null) {
      const vt = chapterTiming.value.verses.find(v => v.verse === playingVerse.value)
      if (vt) {
        const span = Math.max(1, vt.timestampTo - vt.timestampFrom)
        const ms = el.currentTime * 1000
        progressPct.value = Math.min(100, Math.max(0, ((ms - vt.timestampFrom) / span) * 100))
        syncQuranPositionState(ms)
      }
    } else if (el.duration && Number.isFinite(el.duration)) {
      progressPct.value = Math.min(100, Math.max(0, (el.currentTime / el.duration) * 100))
    }

    if (!usingChapterAudio.value || !chapterTiming.value) return
    const ms = el.currentTime * 1000

    if (spanPauseAtMs.value != null && ms >= spanPauseAtMs.value - 40) {
      el.pause()
      isPlaying.value = false
      spanPauseAtMs.value = null
      onPracticeListenFinished()
      return
    }

    if (!queueMode.value && playingVerse.value != null) {
      const vt = chapterTiming.value.verses.find(v => v.verse === playingVerse.value)
      if (vt && ms >= vt.timestampTo - 40) {
        if (abLoop.start && abLoop.end && playingVerse.value === abLoop.end && experience.value !== 'practice') {
          playVerse(abLoop.start, { queue: true })
          return
        }
        el.pause()
        isPlaying.value = false
        activeWordIndex.value = null
        progressPct.value = 100
        onPracticeListenFinished()
        return
      }
    }

    // One ayah on its own stays on that ayah, even where the recording overlaps the next.
    const { verses } = chapterTiming.value
    const hit = activeWordAt(ms, queueMode.value ? verses : verses.filter(v => v.verse === playingVerse.value))
    if (!hit) return
    if (hit.verse && hit.verse !== playingVerse.value) {
      if (abLoop.start && abLoop.end && hit.verse > abLoop.end) {
        playVerse(abLoop.start, { queue: true })
        return
      }
      playingVerse.value = hit.verse
      savePosition(selectedChapter.value, hit.verse)
      scrollToVerse(hit.verse)
      if (modes.tafsir) loadTafsir(hit.verse)
    }
    activeWordIndex.value = modes.wordSync ? hit.wordIndex : null
  }

  function toggleAyah(verse) {
    if (playingVerse.value === verse && isPlaying.value) {
      audioEl.value?.pause()
      isPlaying.value = false
      queueMode.value = false
      return
    }
    playVerse(verse, { queue: false })
  }

  function toggleSurah() {
    if (surahPlaying.value) {
      audioEl.value?.pause()
      isPlaying.value = false
      queueMode.value = false
      return
    }
    // A practice link names the ayah to start at.
    const linked = experience.value === 'practice' && Number(q.route.query.ayah)
    const start = playingVerse.value || linked || ayahs.value[0]?.verse
    if (start == null) return
    // Practice: play current ayah only; no continuous queue past uncleared ayahs.
    playVerse(start, { queue: experience.value !== 'practice' })
  }

  function toggleStickyPlay() {
    if (isPlaying.value) {
      audioEl.value?.pause()
      isPlaying.value = false
      return
    }
    if (playingVerse.value && audioEl.value?.src) {
      audioEl.value.play().then(() => { isPlaying.value = true }).catch(() => {
        audioError.value = t('quran.audioError')
      })
      return
    }
    toggleSurah()
  }

  /** One dock play: pause, or practice hear-again, or normal play. */
  function onDockPlay() {
    if (practicePhase.value === 'recording' || practicePhase.value === 'checking') return
    if (isPlaying.value) {
      audioEl.value?.pause()
      isPlaying.value = false
      return
    }
    if (experience.value === 'practice' && playingVerse.value != null) {
      replayCurrentForPractice()
      return
    }
    toggleStickyPlay()
  }

  function onDockPrimary() {
    if (dockPrimaryIsMic.value) {
      togglePracticeRecord()
      return
    }
    onDockPlay()
  }

  function stepAyah(delta) {
    if (experience.value === 'practice' && delta > 0 && !canAdvancePractice.value) {
      practiceError.value = t('quran.practice.locked')
      return
    }
    if (experience.value === 'practice' && delta < 0 && practiceBlocksNav.value
      && !['clear', 'idle', 'awaiting_repeat'].includes(practicePhase.value)) {
      return
    }
    if (playingVerse.value == null) {
      const first = ayahs.value[0]?.verse || 1
      playVerse(first, {
        queue: experience.value === 'practice' ? false : delta > 0 ? true : queueMode.value,
      })
      return
    }
    const current = playingVerse.value || 1
    const next = current + delta
    if (!ayahs.value.some(a => a.verse === next)) return
    if (experience.value === 'practice') {
      practicePhase.value = 'idle'
      practiceWrongWords.value = []
    }
    playVerse(next, { queue: experience.value === 'practice' ? false : queueMode.value })
  }

  function setAbMarker() {
    const v = playingVerse.value || 1
    if (!abLoop.start) {
      abLoop.start = v
      abLoop.end = null
      return
    }
    if (!abLoop.end) {
      abLoop.end = Math.max(abLoop.start, v)
      queueMode.value = true
      return
    }
    abLoop.start = null
    abLoop.end = null
  }

  function cycleSleep() {
    const idx = QURAN_SLEEP_MINUTES.indexOf(sleepMinutes.value)
    sleepMinutes.value = QURAN_SLEEP_MINUTES[(idx + 1) % QURAN_SLEEP_MINUTES.length]
    if (sleepTimer) {
      clearTimeout(sleepTimer)
      sleepTimer = null
    }
    if (sleepMinutes.value > 0) {
      sleepTimer = setTimeout(() => {
        stopAudio()
        sleepMinutes.value = 0
      }, sleepMinutes.value * 60 * 1000)
    }
  }

  function updateMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    const name = activeSurah.value?.englishname || activeSurah.value?.name || 'Quran'
    if (typeof MediaMetadata !== 'undefined') {
      session.metadata = new MediaMetadata({
        title: playingVerse.value ? `${name} · ${selectedChapter.value}:${playingVerse.value}` : name,
        artist: activeReciter.value.label,
        album: "Athar Al 'Ilm · Qur'an",
        artwork: MEDIA_ARTWORK,
      })
    }
    session.setActionHandler('play', () => toggleStickyPlay())
    session.setActionHandler('pause', () => {
      audioEl.value?.pause()
      isPlaying.value = false
    })
    session.setActionHandler('previoustrack', () => stepAyah(-1))
    session.setActionHandler('nexttrack', () => stepAyah(1))
    try {
      session.setActionHandler('seekto', (details) => {
        if (Number.isFinite(details?.seekTime) && audioEl.value) {
          audioEl.value.currentTime = details.seekTime
          onTimeUpdate()
        }
      })
    } catch { /* optional in browsers */ }
    session.playbackState = isPlaying.value ? 'playing' : 'paused'
  }

  let lastQuranPosSync = 0
  function syncQuranPositionState(ms) {
    const session = typeof navigator !== 'undefined' && navigator.mediaSession ? navigator.mediaSession : null
    if (!session || !usingChapterAudio.value || !chapterTiming.value || playingVerse.value == null) return
    const vt = chapterTiming.value.verses.find(v => v.verse === playingVerse.value)
    if (!vt) return
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    if (now - lastQuranPosSync < 1000) return
    lastQuranPosSync = now
    setPositionStateSafe(session, {
      position: (ms - vt.timestampFrom) / 1000,
      duration: Math.max(0.5, (vt.timestampTo - vt.timestampFrom) / 1000),
      playbackRate: playbackSpeed.value,
    })
  }

  watch(isPlaying, (playing) => {
    const session = typeof navigator !== 'undefined' && navigator.mediaSession ? navigator.mediaSession : null
    if (session) session.playbackState = playing ? 'playing' : 'paused'
  })

  function onAudioEnded() {
    if (experience.value === 'practice') {
      isPlaying.value = false
      onPracticeListenFinished()
      return
    }
    if (abLoop.start && abLoop.end) {
      playVerse(abLoop.start, { queue: true })
      return
    }
    if (usingChapterAudio.value) {
      stopAudio()
      return
    }
    if (!queueMode.value || !playingVerse.value) {
      isPlaying.value = false
      return
    }
    const verses = ayahs.value.map(a => a.verse)
    const idx = verses.indexOf(playingVerse.value)
    const next = verses[idx + 1]
    if (next == null) {
      stopAudio()
      return
    }
    playVerse(next, { queue: true })
  }

  function onAudioError() {
    isPlaying.value = false
    audioError.value = t('quran.audioError')
  }

  async function loadTafsir(verse) {
    const chapter = selectedChapter.value
    // Single-ayah Tafsir can be requested from the ayah menu with the global layer off.
    if (!chapter) return
    const key = tafsirCacheKey(chapter, verse)
    if (tafsirMap.value[key]) return
    tafsirLoadingKey.value = key
    try {
      const result = await quranApi.getTafsir(chapter, verse)
      if (selectedChapter.value !== chapter) return
      tafsirName.value = result.name || tafsirName.value
      tafsirMap.value = { ...tafsirMap.value, [key]: result.text }
    } catch {
      if (selectedChapter.value !== chapter) return
      tafsirMap.value = { ...tafsirMap.value, [key]: t('quran.tafsir.error') }
    } finally {
      if (tafsirLoadingKey.value === key) tafsirLoadingKey.value = null
    }
  }

  onBeforeUnmount(() => {
    if (sleepTimer) clearTimeout(sleepTimer)
  })

  return {
    playbackSpeed,
    progressPct,
    dockToolsOpen,
    abLoop,
    tafsirText,
    tafsirIsLoading,
    liveStatus,
    dockPrimaryIsMic,
    dockPrimaryLabel,
    dockPrimaryEnabled,
    stickyTitle,
    dockSubtitle,
    abLabel,
    sleepLabel,
    cycleSpeed,
    applyPlaybackRate,
    onAudioPlay,
    stopAudio,
    scrollToVerse,
    ensureChapterTiming,
    playVerse,
    onTimeUpdate,
    toggleAyah,
    toggleStickyPlay,
    onDockPrimary,
    stepAyah,
    setAbMarker,
    cycleSleep,
    onAudioEnded,
    onAudioError,
    loadTafsir,
  }
}
