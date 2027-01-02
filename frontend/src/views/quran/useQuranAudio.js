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
  reciterHasTiming,
  saveSpeed,
  surahTitle,
  tafsirCacheKey,
  wordSyncIdForReciter,
} from '@/api/quran'
import { savePosition } from '@/api/quranPosition'
import { OFFLINE_DOWNLOADS } from '@/utils/offlineSwitch'

const absoluteUrl = (url) => new URL(url, globalThis.location?.href || 'http://localhost/').href

// How long a recording may take to say how long it is, before it is played regardless.
const METADATA_LIMIT = 10000

/** Only with downloads switched on: are this surah's ayah files, by this reciter, on the device? */
async function storedHere(surah, reciter) {
  try {
    const { getDownload } = await import('@/utils/offlineQuran')
    return (await getDownload({ surah, reciter }))?.state === 'ready'
  } catch {
    return false
  }
}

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
  const { t, modes, experience, reciterId, audioEl, playingVerse, activeWordIndex, isPlaying, queueMode, audioError, timingError, chapterTiming, usingChapterAudio, tafsirMap, tafsirLoadingKey, tafsirName, activeReciter, selectedChapter, activeSurah, ayahs, syncShareQuery, practicePhase, practiceError, practiceWrongWords, practiceHeardWords, practiceSpokenWord, practiceSpeaking, spanPauseAtMs, practiceBlocksNav, canAdvancePractice, canRecordPractice, practiceStatusText, clearPracticeTimers, onPracticeListenFinished, replayCurrentForPractice, togglePracticeRecord, stopPracticeLevelMeter, stopPracticeSpeechRec } = q

  const playbackSpeed = ref(loadSavedSpeed())

  const progressPct = ref(0)

  const dockToolsOpen = ref(false)

  const abLoop = reactive({ start: null, end: null })

  const repeatMode = ref('off')

  const speeds = computed(() => QURAN_SPEEDS)

  const sleepMinutes = ref(0)

  let sleepTimer = null

  let playToken = 0

  // True from the moment an ayah is asked for until it sounds, while the element still says paused.
  let starting = false

  function tafsirText(verse) {
    return tafsirMap.value[tafsirCacheKey(selectedChapter.value, verse)] || ''
  }

  const tafsirInflight = reactive(new Set())

  function tafsirIsLoading(verse) {
    return tafsirInflight.has(tafsirCacheKey(selectedChapter.value, verse))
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
    const name = surahTitle(activeSurah.value, q.locale?.value)
    if (playingVerse.value) {
      return `${name} · ${selectedChapter.value}:${playingVerse.value}`
    }
    return name
  })

  /** One dock line: practice status or error. */
  const dockSubtitle = computed(() => practiceError.value || practiceStatusText.value)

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
    starting = false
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
    // A reciter without timings is never swapped for one who has them.
    if (!reciterHasTiming(activeReciter.value)) {
      timingError.value = ''
      return null
    }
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
    starting = true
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

    // A downloaded surah plays its own ayah files, without word highlight, so it needs no connection.
    // A reciter with one file a surah is already stored as the player asks for it.
    const stored = OFFLINE_DOWNLOADS && !activeReciter.value.chapterAudioBase
      && await storedHere(chapter, activeReciter.value.id)
    if (stale()) return

    if (!stored && (modes.wordSync || activeReciter.value.customTiming)) {
      const timing = await ensureChapterTiming()
      if (stale()) return
      if (timing?.audioUrl) {
        const vt = timing.verses.find(v => v.verse === target)
        usingChapterAudio.value = true
        // The whole address: reciters name their files alike.
        const needLoad = !el.src || absoluteUrl(el.src) !== absoluteUrl(timing.audioUrl)
        if (needLoad) {
          el.src = timing.audioUrl
          // A file that never loads must not hold the player: play() below then says what is wrong.
          await new Promise((resolve) => {
            const done = () => {
              clearTimeout(limit)
              el.removeEventListener('loadedmetadata', done)
              el.removeEventListener('error', done)
              resolve()
            }
            const limit = setTimeout(done, METADATA_LIMIT)
            el.addEventListener('loadedmetadata', done)
            el.addEventListener('error', done)
            el.load()
          })
          if (stale()) return
        }
        if (vt) el.currentTime = Math.max(0, vt.timestampFrom / 1000)
        try {
          applyPlaybackRate()
          await el.play()
          if (stale()) return
          starting = false
          isPlaying.value = true
          scrollToVerse(target)
          if (modes.tafsir) loadTafsir(target)
          updateMediaSession()
        } catch {
          if (stale()) return
          starting = false
          isPlaying.value = false
          audioError.value = t('quran.audioError')
        }
        return
      }
      if (activeReciter.value.customTiming) {
        starting = false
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
      starting = false
      isPlaying.value = true
      scrollToVerse(target)
      if (modes.tafsir) loadTafsir(target)
      updateMediaSession()
    } catch {
      if (stale()) return
      starting = false
      isPlaying.value = false
      audioError.value = t('quran.audioError')
    }
  }

  /** A new reciter takes over the same ayah. A paused one is unloaded, so Play cannot resume the old voice. */
  function changeReciter() {
    chapterTiming.value = null
    if (playingVerse.value == null) return
    if (isPlaying.value || starting) {
      playVerse(playingVerse.value, { queue: queueMode.value })
      return
    }
    const el = audioEl.value
    el?.removeAttribute('src')
    el?.load()
    usingChapterAudio.value = false
    activeWordIndex.value = null
    progressPct.value = 0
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

    const studioRep = experience.value === 'practice' ? 'off' : repeatMode.value

    if (abLoop.start != null && abLoop.end != null && playingVerse.value === abLoop.end && experience.value !== 'practice') {
      const endVt = chapterTiming.value.verses.find(v => v.verse === abLoop.end)
      if (endVt && ms >= endVt.timestampTo - 40) {
        playVerse(abLoop.start, { queue: true })
        return
      }
    }

    if (!queueMode.value && playingVerse.value != null) {
      const vt = chapterTiming.value.verses.find(v => v.verse === playingVerse.value)
      if (vt && ms >= vt.timestampTo - 40) {
        if (studioRep === 'ayah') {
          el.currentTime = Math.max(0, vt.timestampFrom / 1000)
          activeWordIndex.value = null
          progressPct.value = 0
          applyPlaybackRate()
          isPlaying.value = true
          try { Promise.resolve(el.play()).catch(() => {}) } catch { /* optional in tests */ }
          return
        }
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

  function armSleepMinutes(mins) {
    if (sleepTimer) {
      clearTimeout(sleepTimer)
      sleepTimer = null
    }
    sleepMinutes.value = mins > 0 ? mins : 0
    if (mins > 0) {
      sleepTimer = setTimeout(() => {
        sleepTimer = null
        stopAudio()
        sleepMinutes.value = 0
      }, mins * 60 * 1000)
    }
  }

  function setSleep(minutes) {
    const m = Number(minutes)
    if (!QURAN_SLEEP_MINUTES.includes(m)) return
    armSleepMinutes(m)
  }

  function ayahBounds() {
    const list = ayahs.value.map(a => Number(a.verse)).filter(Number.isFinite)
    if (!list.length) return { min: 1, max: 1 }
    return { min: Math.min(...list), max: Math.max(...list) }
  }

  function setRepeatMode(mode) {
    const next = ['off', 'ayah', 'surah', 'range'].includes(mode) ? mode : 'off'
    repeatMode.value = next
    if (next === 'range') {
      const { min, max } = ayahBounds()
      let s = Number(abLoop.start)
      let e = Number(abLoop.end)
      if (!Number.isFinite(s) || !Number.isFinite(e) || abLoop.start == null || abLoop.end == null) {
        s = Math.min(max, Math.max(min, Number(playingVerse.value || ayahs.value[0]?.verse || 1)))
        e = Math.min(max, s + 4)
      } else {
        s = Math.min(max, Math.max(min, Math.round(s)))
        e = Math.min(max, Math.max(min, Math.round(e)))
      }
      abLoop.start = Math.min(s, e)
      abLoop.end = Math.max(s, e)
      queueMode.value = true
      return
    }
    // off / ayah / surah never keep legacy A–B markers looping behind their back.
    abLoop.start = null
    abLoop.end = null
  }

  function setAbRange(startVerse, endVerse) {
    const a = Number(startVerse)
    const b = Number(endVerse)
    if (!Number.isFinite(a) || !Number.isFinite(b)) return
    const { min, max } = ayahBounds()
    const lo = Math.min(max, Math.max(min, Math.round(Math.min(a, b))))
    const hi = Math.min(max, Math.max(min, Math.round(Math.max(a, b))))
    abLoop.start = lo
    abLoop.end = Math.max(lo, hi)
    repeatMode.value = 'range'
    queueMode.value = true

    const verses = ayahs.value.map(x => x.verse)
    const firstTarget = verses.includes(lo) ? lo : verses[0]
    if (firstTarget == null) return
    const el = audioEl.value
    if (playingVerse.value == null || !el?.src) {
      playVerse(firstTarget, { queue: true })
    } else if (playingVerse.value < lo || playingVerse.value > abLoop.end) {
      playVerse(firstTarget, { queue: true })
    }
  }

  const canSeekProgress = computed(() => {
    if (experience.value === 'practice') return false
    if (playingVerse.value == null || !audioEl.value) return false
    if (usingChapterAudio.value === true) {
      const vt = chapterTiming.value?.verses?.find(v => v.verse === playingVerse.value)
      return Boolean(
        vt
        && Number.isFinite(vt.timestampFrom)
        && Number.isFinite(vt.timestampTo)
        && vt.timestampTo - vt.timestampFrom > 0,
      )
    }
    const dur = audioEl.value.duration
    return Number.isFinite(dur) && dur > 0
  })

  function seekProgress(percent) {
    const pct = Number(percent)
    if (!Number.isFinite(pct) || !canSeekProgress.value) return
    const clamped = Math.min(100, Math.max(0, pct))
    const el = audioEl.value
    if (usingChapterAudio.value && chapterTiming.value) {
      const vt = chapterTiming.value.verses.find(v => v.verse === playingVerse.value)
      if (!vt || !(vt.timestampTo - vt.timestampFrom > 0)) return
      const startS = vt.timestampFrom / 1000
      const endS = vt.timestampTo / 1000
      const spanS = endS - startS
      // Stay at least 60ms inside the span so onTimeUpdate's -40ms gate never ends the ayah.
      const target = Math.max(startS, Math.min(endS - 0.06, startS + spanS * (clamped / 100)))
      el.currentTime = target
      progressPct.value = ((target - startS) / spanS) * 100
      onTimeUpdate()
      return
    }
    if (Number.isFinite(el.duration) && el.duration > 0) {
      const raw = (clamped / 100) * el.duration
      el.currentTime = Math.max(0, Math.min(el.duration - 0.06, raw))
      progressPct.value = clamped
      onTimeUpdate()
      savePosition(selectedChapter.value, playingVerse.value)
    }
  }

  function updateMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    const surah = activeSurah.value
    const name = (q.locale?.value === 'ar' ? surah?.arabicname : surah?.englishname || surah?.name) || 'Quran'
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
    const studioRep = repeatMode.value
    if (studioRep === 'ayah' && playingVerse.value != null) {
      playVerse(playingVerse.value, { queue: false })
      return
    }
    if (abLoop.start && abLoop.end) {
      // Ayah files go on to the end of the range before it starts again.
      const inRange = !usingChapterAudio.value && playingVerse.value < abLoop.end
      playVerse(inRange ? playingVerse.value + 1 : abLoop.start, { queue: true })
      return
    }
    if (studioRep === 'surah') {
      const verses = ayahs.value.map(a => a.verse)
      const first = verses[0]
      const last = verses[verses.length - 1]
      if (first != null && (usingChapterAudio.value || !queueMode.value || playingVerse.value == null || playingVerse.value >= last)) {
        playVerse(first, { queue: true })
        return
      }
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
    if (tafsirMap.value[key] || tafsirInflight.has(key)) return
    tafsirLoadingKey.value = key
    tafsirInflight.add(key)
    try {
      const result = await quranApi.getTafsir(chapter, verse)
      if (selectedChapter.value !== chapter) return
      tafsirName.value = result.name || tafsirName.value
      tafsirMap.value = { ...tafsirMap.value, [key]: result.text }
    } catch {
      if (selectedChapter.value !== chapter) return
      tafsirMap.value = { ...tafsirMap.value, [key]: t('quran.tafsir.error') }
    } finally {
      tafsirInflight.delete(key)
      if (tafsirLoadingKey.value === key) tafsirLoadingKey.value = null
    }
  }

  onBeforeUnmount(() => {
    if (sleepTimer) {
      clearTimeout(sleepTimer)
      sleepTimer = null
    }
  })

  return {
    playbackSpeed,
    speed: playbackSpeed,
    speeds,
    progressPct,
    dockToolsOpen,
    abLoop,
    repeatMode,
    sleepMinutes,
    canSeekProgress,
    setRepeatMode,
    setAbRange,
    setSpeed,
    setSleep,
    seekProgress,
    tafsirText,
    tafsirIsLoading,
    liveStatus,
    dockPrimaryIsMic,
    dockPrimaryLabel,
    dockPrimaryEnabled,
    stickyTitle,
    dockSubtitle,
    cycleSpeed,
    applyPlaybackRate,
    changeReciter,
    onAudioPlay,
    stopAudio,
    scrollToVerse,
    ensureChapterTiming,
    playVerse,
    onTimeUpdate,
    toggleStickyPlay,
    onDockPrimary,
    stepAyah,
    onAudioEnded,
    onAudioError,
    loadTafsir,
  }
}
