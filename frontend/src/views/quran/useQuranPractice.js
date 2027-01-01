import { computed, reactive, ref } from 'vue'
import {
  correctionMatchesTarget,
  matchSpokenWords,
  practiceAdvanceAllowed,
  quranApi,
  spanBoundsFromWordIndices,
  splitAyahWords,
  wordIndicesFromMuaalemErrors,
} from '@/api/quran'

export function useQuranPractice(q) {
  const { t, experience, audioEl, playingVerse, activeWordIndex, isPlaying, chapterTiming, usingChapterAudio, selectedChapter, ayahs } = q
  // Defined by a later composable; resolved on q at call time.
  const applyPlaybackRate = (...args) => q.applyPlaybackRate(...args)
  const playVerse = (...args) => q.playVerse(...args)

  const PRACTICE_AUTO_MIC_KEY = 'athar-practice-automic'

  function loadPracticeAutoMic() {
    try {
      return localStorage.getItem(PRACTICE_AUTO_MIC_KEY) === 'true'
    } catch {
      return false
    }
  }

  // Opt-in automatic microphone: off by default so practice never prompts unasked.
  const practiceAutoMic = ref(loadPracticeAutoMic())

  function setPracticeAutoMic(on) {
    practiceAutoMic.value = Boolean(on)
    try {
      localStorage.setItem(PRACTICE_AUTO_MIC_KEY, practiceAutoMic.value ? 'true' : 'false')
    } catch { /* storage optional */ }
    if (!practiceAutoMic.value && practiceAutoRecordTimer) {
      clearTimeout(practiceAutoRecordTimer)
      practiceAutoRecordTimer = null
    }
  }

  const practicePhase = ref('idle')

  const practiceError = ref('')

  const practiceWrongWords = ref([])

  const practiceHeardWords = ref([])

  const practiceSpokenWord = ref(null)

  const practiceLevel = ref(0)

  const practiceSpeaking = ref(false)

  // "surah:ayah" that passed the check.
  const practiceCleared = reactive({})
  const ayahKey = verse => `${selectedChapter.value}:${verse}`

  const practiceServerAdvisory = ref('')

  const spanPauseAtMs = ref(null)

  let mediaRecorder = null

  let recordChunks = []

  let practiceAudioCtx = null

  let practiceAnalyser = null

  let practiceLevelRaf = 0

  let practiceSilenceTimer = null

  let practiceHadSpeech = false

  let practiceSpeechRec = null

  let practiceAdvanceTimer = null

  let practiceAutoRecordTimer = null

  const SILENCE_MS = 1200

  const SPEAK_LEVEL = 0.08

  let micRequest = 0

  const practiceBlocksNav = computed(() => (
    experience.value === 'practice'
    && ['listening', 'recording', 'checking', 'correcting'].includes(practicePhase.value)
  ))

  const canAdvancePractice = computed(() => {
    if (experience.value !== 'practice') return true
    const v = playingVerse.value
    if (v == null) return false
    return practiceAdvanceAllowed(practiceCleared[ayahKey(v)] === true)
  })

  const canRecordPractice = computed(() => (
    experience.value === 'practice'
    && playingVerse.value != null
    && ['awaiting_repeat', 'clear', 'recording'].includes(practicePhase.value)
  ))

  const practiceStatusText = computed(() => {
    if (practiceError.value && (practicePhase.value === 'awaiting_repeat' || practicePhase.value === 'idle')) {
      return t('quran.practice.status.retry')
    }
    switch (practicePhase.value) {
      case 'listening':
        return t('quran.practice.status.listening')
      case 'awaiting_repeat':
        return t('quran.practice.status.awaiting')
      case 'recording':
        return practiceSpeaking.value
          ? t('quran.practice.status.speaking')
          : t('quran.practice.status.recording')
      case 'checking':
        return t('quran.practice.status.checking')
      case 'correcting':
        return t('quran.practice.status.correcting')
      case 'clear':
        return t('quran.practice.status.clear')
      default:
        return t('quran.practice.status.idle')
    }
  })

  function wordClass(verse, wordIndex) {
    if (experience.value === 'practice' && playingVerse.value === verse) {
      if (practiceWrongWords.value.includes(wordIndex)) {
        return 'quran-word--wrong bg-danger-bg text-danger'
      }
      if (practicePhase.value === 'recording' || practicePhase.value === 'checking') {
        if (practiceSpokenWord.value === wordIndex) {
          return 'quran-word--spoken bg-coral text-white'
        }
        if (practiceHeardWords.value.includes(wordIndex)) {
          return 'quran-word--heard bg-panel text-heading'
        }
      }
      if (practicePhase.value === 'clear' && practiceHeardWords.value.includes(wordIndex)) {
        return 'quran-word--heard bg-panel text-heading'
      }
    }
    const active = playingVerse.value === verse && activeWordIndex.value === wordIndex
    if (active) return 'quran-word--active bg-highlight text-on-highlight'
    if (playingVerse.value === verse) return 'text-heading'
    return ''
  }

  function resetPracticeState() {
    clearPracticeTimers()
    stopPracticeSpeechRec()
    stopPracticeLevelMeter()
    practicePhase.value = 'idle'
    practiceError.value = ''
    practiceWrongWords.value = []
    practiceHeardWords.value = []
    practiceSpokenWord.value = null
    practiceLevel.value = 0
    practiceSpeaking.value = false
    spanPauseAtMs.value = null
    stopPracticeRecorder()
  }

  function clearPracticeTimers() {
    if (practiceSilenceTimer) {
      clearTimeout(practiceSilenceTimer)
      practiceSilenceTimer = null
    }
    if (practiceAdvanceTimer) {
      clearTimeout(practiceAdvanceTimer)
      practiceAdvanceTimer = null
    }
    if (practiceAutoRecordTimer) {
      clearTimeout(practiceAutoRecordTimer)
      practiceAutoRecordTimer = null
    }
  }

  function enterAwaitingRepeat() {
    if (experience.value !== 'practice') return
    practicePhase.value = 'awaiting_repeat'
    spanPauseAtMs.value = null
    practiceHeardWords.value = []
    practiceSpokenWord.value = null
    // Open the mic automatically only when the learner opted in; otherwise wait for an explicit tap.
    if (practiceAutoRecordTimer) {
      clearTimeout(practiceAutoRecordTimer)
      practiceAutoRecordTimer = null
    }
    if (practiceAutoMic.value) {
      practiceAutoRecordTimer = setTimeout(() => {
        practiceAutoRecordTimer = null
        if (practicePhase.value === 'awaiting_repeat' && experience.value === 'practice') {
          togglePracticeRecord()
        }
      }, 350)
    }
  }

  function onPracticeListenFinished() {
    if (experience.value !== 'practice') return
    if (practicePhase.value === 'listening' || practicePhase.value === 'correcting') {
      enterAwaitingRepeat()
    }
  }

  function replayCurrentForPractice() {
    const v = playingVerse.value || ayahs.value[0]?.verse
    if (v == null) return
    clearPracticeTimers()
    stopPracticeSpeechRec()
    stopPracticeLevelMeter()
    stopPracticeRecorder()
    delete practiceCleared[ayahKey(v)]
    practiceWrongWords.value = []
    practiceHeardWords.value = []
    practiceSpokenWord.value = null
    practiceError.value = ''
    playVerse(v, { queue: false })
  }

  async function togglePracticeRecord() {
    if (practiceAutoRecordTimer) {
      clearTimeout(practiceAutoRecordTimer)
      practiceAutoRecordTimer = null
    }
    if (practicePhase.value === 'recording') {
      stopPracticeRecorder(true)
      return
    }
    practiceError.value = ''
    practiceWrongWords.value = []
    practiceHeardWords.value = []
    practiceSpokenWord.value = null
    practiceHadSpeech = false
    const request = ++micRequest
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (request !== micRequest) {
        stream.getTracks().forEach((tr) => tr.stop())
        return
      }
      recordChunks = []
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : 'audio/webm'
      mediaRecorder = new MediaRecorder(stream, { mimeType: mime })
      mediaRecorder.ondataavailable = (e) => {
        if (e.data?.size) recordChunks.push(e.data)
      }
      mediaRecorder.onstop = async () => {
        stopPracticeSpeechRec()
        stopPracticeLevelMeter()
        stream.getTracks().forEach((tr) => tr.stop())
        const blob = new Blob(recordChunks, { type: mime })
        recordChunks = []
        mediaRecorder = null
        await checkPracticeRecording(blob)
      }
      // no timeslice: one complete webm/mp4 for decodeAudioData → WAV
      mediaRecorder.start()
      practicePhase.value = 'recording'
      startPracticeLevelMeter(stream)
      startPracticeSpeechRec()
    } catch {
      practiceError.value = t('quran.practice.micError')
      practicePhase.value = 'awaiting_repeat'
    }
  }

  function startPracticeLevelMeter(stream) {
    stopPracticeLevelMeter()
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext
      if (!Ctx) return
      practiceAudioCtx = new Ctx()
      const source = practiceAudioCtx.createMediaStreamSource(stream)
      practiceAnalyser = practiceAudioCtx.createAnalyser()
      practiceAnalyser.fftSize = 512
      source.connect(practiceAnalyser)
      const data = new Uint8Array(practiceAnalyser.fftSize)
      const tick = () => {
        if (!practiceAnalyser || practicePhase.value !== 'recording') return
        practiceAnalyser.getByteTimeDomainData(data)
        let sum = 0
        for (let i = 0; i < data.length; i += 1) {
          const v = (data[i] - 128) / 128
          sum += v * v
        }
        const rms = Math.sqrt(sum / data.length)
        practiceLevel.value = Math.min(1, rms * 3.2)
        const speaking = practiceLevel.value >= SPEAK_LEVEL
        practiceSpeaking.value = speaking
        if (speaking) {
          practiceHadSpeech = true
          if (practiceSilenceTimer) {
            clearTimeout(practiceSilenceTimer)
            practiceSilenceTimer = null
          }
        } else if (practiceHadSpeech && !practiceSilenceTimer) {
          practiceSilenceTimer = setTimeout(() => {
            if (practicePhase.value === 'recording') stopPracticeRecorder(true)
          }, SILENCE_MS)
        }
        practiceLevelRaf = requestAnimationFrame(tick)
      }
      practiceLevelRaf = requestAnimationFrame(tick)
    } catch {
      /* meter optional */
    }
  }

  function stopPracticeLevelMeter() {
    if (practiceLevelRaf) {
      cancelAnimationFrame(practiceLevelRaf)
      practiceLevelRaf = 0
    }
    if (practiceSilenceTimer) {
      clearTimeout(practiceSilenceTimer)
      practiceSilenceTimer = null
    }
    practiceSpeaking.value = false
    practiceLevel.value = 0
    try {
      practiceAudioCtx?.close?.()
    } catch { /* ignore */ }
    practiceAudioCtx = null
    practiceAnalyser = null
  }

  function startPracticeSpeechRec() {
    stopPracticeSpeechRec()
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Rec) return
    const ayah = ayahs.value.find(a => a.verse === playingVerse.value)
    const words = ayah?.words?.length ? ayah.words : splitAyahWords(ayah?.arabic || '')
    if (!words.length) return
    try {
      practiceSpeechRec = new Rec()
      practiceSpeechRec.lang = 'ar-SA'
      practiceSpeechRec.continuous = true
      practiceSpeechRec.interimResults = true
      practiceSpeechRec.onresult = (ev) => {
        if (practicePhase.value !== 'recording') return
        let transcript = ''
        for (let i = 0; i < ev.results.length; i += 1) {
          transcript += `${ev.results[i][0]?.transcript || ''} `
        }
        const hit = matchSpokenWords(words, transcript)
        practiceHeardWords.value = hit.heard
        practiceSpokenWord.value = hit.current
        activeWordIndex.value = hit.current
        // Live cue only — muaalem still verifies after silence/stop.
        if (hit.complete && practiceHadSpeech) {
          stopPracticeRecorder(true)
        }
      }
      practiceSpeechRec.onerror = () => {
        /* browser ASR optional; silence+muaalem still run */
      }
      practiceSpeechRec.start()
    } catch {
      practiceSpeechRec = null
    }
  }

  function stopPracticeSpeechRec() {
    if (!practiceSpeechRec) return
    try {
      practiceSpeechRec.onresult = null
      practiceSpeechRec.onerror = null
      practiceSpeechRec.stop()
    } catch { /* ignore */ }
    practiceSpeechRec = null
  }

  function stopPracticeRecorder(finalize = false) {
    if (practiceSilenceTimer) {
      clearTimeout(practiceSilenceTimer)
      practiceSilenceTimer = null
    }
    if (!mediaRecorder) return
    if (finalize) {
      if (mediaRecorder.state === 'recording') mediaRecorder.stop()
      return
    }
    discardPracticeRecorder()
  }

  /** Stop and drop the take without uploading: onstop is detached first. */
  function discardPracticeRecorder() {
    const rec = mediaRecorder
    micRequest += 1
    mediaRecorder = null
    recordChunks = []
    stopPracticeSpeechRec()
    stopPracticeLevelMeter()
    if (!rec) return
    rec.onstop = null
    rec.ondataavailable = null
    try {
      if (rec.state !== 'inactive') rec.stop()
    } catch { /* ignore */ }
    try {
      rec.stream?.getTracks?.().forEach((tr) => tr.stop())
    } catch { /* ignore */ }
  }

  async function checkPracticeRecording(blob) {
    const verse = playingVerse.value
    const chapter = selectedChapter.value
    if (verse == null || !chapter) return
    if (!blob || blob.size < 800) {
      practicePhase.value = 'awaiting_repeat'
      practiceError.value = t('quran.practice.tooShort')
      return
    }
    practicePhase.value = 'checking'
    practiceError.value = ''
    practiceSpeaking.value = false
    try {
      const result = await quranApi.correctRecitation(blob)
      if (practicePhase.value !== 'checking' || playingVerse.value !== verse) return
      practiceServerAdvisory.value = result.advisory || ''
      const errors = Array.isArray(result.errors) ? result.errors : []
      const matched = correctionMatchesTarget(result, chapter, verse)
      if (!matched || errors.length) {
        const words = matched
          ? wordIndicesFromMuaalemErrors(result)
          : []
        practiceWrongWords.value = words.length ? words : []
        practiceSpokenWord.value = words[0] || null
        practiceCleared[`${chapter}:${verse}`] = false
        practiceError.value = matched
          ? t('quran.practice.needsFix')
          : t('quran.practice.wrongAyah')
        await playWrongSpanOrAyah(verse, words)
        return
      }
      const ayah = ayahs.value.find(a => a.verse === verse)
      const n = ayah?.words?.length || splitAyahWords(ayah?.arabic || '').length
      practiceHeardWords.value = Array.from({ length: n }, (_, i) => i + 1)
      practiceSpokenWord.value = null
      practiceWrongWords.value = []
      practiceCleared[`${chapter}:${verse}`] = true
      practicePhase.value = 'clear'
      practiceError.value = ''
      if (practiceAdvanceTimer) clearTimeout(practiceAdvanceTimer)
      practiceAdvanceTimer = setTimeout(() => {
        if (experience.value !== 'practice' || practicePhase.value !== 'clear') return
        const verses = ayahs.value.map(a => a.verse)
        const idx = verses.indexOf(verse)
        const next = verses[idx + 1]
        if (next == null) return
        playVerse(next, { queue: false })
      }, 900)
    } catch (err) {
      if (practicePhase.value !== 'checking' || playingVerse.value !== verse) return
      practicePhase.value = 'awaiting_repeat'
      const raw = String(err?.body?.hint || err?.message || '')
      if (/empty_audio|decode|EncodingError|Unable to decode/i.test(raw)) {
        practiceError.value = t('quran.practice.decodeError')
      } else if (err?.status === 429) {
        practiceError.value = t('quran.practice.busyError')
      } else if (err?.status === 413) {
        practiceError.value = t('quran.practice.tooLongError')
      } else {
        practiceError.value = t('quran.practice.checkError')
      }
    }
  }

  async function playWrongSpanOrAyah(verse, wordIndices) {
    const timing = chapterTiming.value
    const vt = timing?.verses?.find((v) => v.verse === verse)
    const bounds = vt ? spanBoundsFromWordIndices(vt.segments, wordIndices) : null
    if (bounds && usingChapterAudio.value) {
      practicePhase.value = 'correcting'
      spanPauseAtMs.value = bounds.endMs
      const el = audioEl.value
      if (!el) {
        enterAwaitingRepeat()
        return
      }
      el.currentTime = Math.max(0, bounds.startMs / 1000)
      activeWordIndex.value = bounds.wordFrom
      try {
        applyPlaybackRate()
        await el.play()
        isPlaying.value = true
      } catch {
        practiceError.value = t('quran.audioError')
        enterAwaitingRepeat()
      }
      return
    }
    // shortcut: no word clocks — replay whole ayah until word-sync timing exists
    await playVerse(verse, { queue: false })
    practicePhase.value = 'correcting'
  }

  return {
    practiceCleared,
    practicePhase,
    practiceError,
    practiceWrongWords,
    practiceHeardWords,
    practiceSpokenWord,
    practiceLevel,
    practiceSpeaking,
    practiceServerAdvisory,
    spanPauseAtMs,
    practiceBlocksNav,
    canAdvancePractice,
    canRecordPractice,
    practiceStatusText,
    wordClass,
    resetPracticeState,
    clearPracticeTimers,
    onPracticeListenFinished,
    replayCurrentForPractice,
    togglePracticeRecord,
    stopPracticeLevelMeter,
    stopPracticeSpeechRec,
    stopPracticeRecorder,
    practiceAutoMic,
    setPracticeAutoMic,
  }
}
