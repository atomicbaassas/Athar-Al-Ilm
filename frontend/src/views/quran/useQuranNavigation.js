import { computed, nextTick, ref, watch } from 'vue'
import {
  chapterForJuz,
  chapterForPage,
  firstPageOfChapter,
  juzForPosition,
  quranApi,
  QURAN_EDITIONS,
  saveModes,
  splitAyahWords,
} from '@/api/quran'
import { resumePosition, savePosition } from '@/api/quranPosition'

/** "2:255", in either kind of digits, as a place that exists. */
export function parsePlace(text, surahs) {
  const western = String(text || '').replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => d.charCodeAt(0) & 0xF)
  const match = western.match(/^\s*(\d{1,3})\s*:\s*(\d{1,3})\s*$/)
  if (!match) return null
  const [chapter, verse] = [Number(match[1]), Number(match[2])]
  const surah = surahs.find((s) => s.chapter === chapter)
  const count = Array.isArray(surah?.verses) ? surah.verses.length : Number(surah?.verses)
  return verse >= 1 && verse <= count ? { chapter, verse } : null
}

export function useQuranNavigation(q) {
  const { t, route, modes, experience, translationLang, showTranslation, chapterTiming, tafsirMap, playingVerse } = q
  // Defined by a later composable; resolved on q at call time.
  const syncShareQuery = (...args) => q.syncShareQuery(...args)
  const stopAudio = (...args) => q.stopAudio(...args)
  const scrollToVerse = (...args) => q.scrollToVerse(...args)
  const ensureChapterTiming = (...args) => q.ensureChapterTiming(...args)
  const loadTafsir = (...args) => q.loadTafsir(...args)

  const readView = ref(((typeof window !== 'undefined') && localStorage.getItem('athar-quran-readview')) === 'mushaf' ? 'mushaf' : 'cards')

  const quranArSize = ref((typeof window !== 'undefined') ? Math.min(2, Math.max(0, Number(localStorage.getItem('athar-quran-ar-size')) || 1)) : 1)

  const mushafPage = ref(1)

  function setReadView(view) {
    readView.value = view
    try { localStorage.setItem('athar-quran-readview', view) } catch { /* ignore */ }
    if (view === 'mushaf') mushafPage.value = firstPageOfChapter(pageRefs.value, selectedChapter.value)
  }

  function stepQuranSize(delta) {
    quranArSize.value = Math.min(2, Math.max(0, quranArSize.value + delta))
    try { localStorage.setItem('athar-quran-ar-size', String(quranArSize.value)) } catch { /* ignore */ }
  }

  const inMushaf = () => experience.value === 'read' && readView.value === 'mushaf'

  function setMushafPage(n, { push = false } = {}) {
    const clamped = Math.min(604, Math.max(1, Number(n) || 1))
    mushafPage.value = clamped
    const chapter = chapterForPage(pageRefs.value, clamped)
    if (chapter && chapter !== selectedChapter.value) selectedChapter.value = chapter
    q.router?.[push ? 'push' : 'replace']({
      query: { ...q.route.query, page: String(clamped), surah: String(chapter || selectedChapter.value) },
    }).catch(() => {})
  }

  function pageForLocation(chapter, verse) {
    const row = (pageRefs.value || []).find(r => (
      (r.start.chapter < chapter || (r.start.chapter === chapter && r.start.verse <= verse))
      && (r.end.chapter > chapter || (r.end.chapter === chapter && r.end.verse >= verse))
    ))
    return row ? Number(row.page) : firstPageOfChapter(pageRefs.value, chapter)
  }

  // Swipe between surahs on cards (mirrored in RTL).
  let cardTouchX = 0

  let cardTouchY = 0

  function onSurahTouchStart(event) {
    const p = event.changedTouches?.[0]
    if (p) { cardTouchX = p.clientX; cardTouchY = p.clientY }
  }

  function onSurahTouchEnd(event) {
    const p = event.changedTouches?.[0]
    if (!p) return
    const dx = p.clientX - cardTouchX
    const dy = p.clientY - cardTouchY
    if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.5) return
    const fingerLeft = dx < 0
    const nextSurah = document.documentElement.dir === 'rtl' ? !fingerLeft : fingerLeft
    goSurah(nextSurah ? 1 : -1)
  }

  const jumpJuz = ref(null)

  const jumpPage = ref(null)

  const juzRefs = ref([])

  const pageRefs = ref([])

  const surahs = ref([])

  const infoLoading = ref(true)

  const infoError = ref('')

  const selectedChapter = ref(null)

  const arabicMap = ref({})

  const translationMap = ref({})

  const translationError = ref('')

  const ayahLoading = ref(false)

  const ayahError = ref('')

  /** The saved place, as it was before this visit wrote over it. */
  const resumed = ref(null)

  const pendingScrollVerse = ref(null)

  const activeSurah = computed(() => surahs.value.find(s => s.chapter === selectedChapter.value) || null)

  const ayahs = computed(() => {
    const verses = Object.keys(arabicMap.value)
      .map(Number)
      .sort((a, b) => a - b)
    return verses.map(verse => {
      const arabic = arabicMap.value[verse] || ''
      return {
        verse,
        arabic,
        words: splitAyahWords(arabic),
        translation: translationMap.value[verse] || '',
      }
    })
  })

  const filteredSurahs = computed(() => surahs.value)

  function verseCount(s) {
    if (Array.isArray(s.verses)) return s.verses.length
    return s.verses || ''
  }

  function chapterToMap(payload) {
    const list = payload?.chapter || []
    const map = {}
    for (const row of list) {
      map[row.verse] = row.text
    }
    return map
  }

  function goSurah(delta) {
    const next = Number(selectedChapter.value) + delta
    if (next < 1 || next > 114) return
    selectChapter(next)
  }

  function jumpToLocation(chapter, verse, page) {
    if (!chapter) return
    // From the phone's surah list, the reader is a new screen.
    const push = Boolean(q.onList?.())
    if (inMushaf()) {
      if (page) {
        setMushafPage(page, { push })
      } else {
        mushafPage.value = pageForLocation(chapter, verse) || mushafPage.value
        q.router?.[push ? 'push' : 'replace']({ query: { ...q.route.query, page: String(mushafPage.value), surah: String(chapter) } }).catch(() => {})
      }
      selectedChapter.value = chapter
    } else if (push || chapter !== selectedChapter.value) {
      selectChapter(chapter, { push, verse: verse || 1 })
    } else if (verse) {
      scrollToVerse(verse)
      savePosition(chapter, verse)
    }
  }

  function goJuz() {
    const n = Number(jumpJuz.value)
    if (!n || n < 1 || n > 30) return
    const ref = (juzRefs.value || []).find(r => Number(r.juz) === n)
    const chapter = ref?.start?.chapter || chapterForJuz(juzRefs.value, n)
    const verse = Number(ref?.start?.verse) || 1
    jumpToLocation(Number(chapter), verse)
    jumpJuz.value = null
  }

  function goPage() {
    const n = Number(jumpPage.value)
    if (!n || n < 1 || n > 604) return
    const ref = (pageRefs.value || []).find(r => Number(r.page) === n)
    const chapter = Number(ref?.start?.chapter) || chapterForPage(pageRefs.value, n)
    const verse = Number(ref?.start?.verse) || 1
    jumpToLocation(chapter, verse, n)
    jumpPage.value = null
  }

  async function loadInfo() {
    infoLoading.value = true
    infoError.value = ''
    try {
      const data = await quranApi.getInfo()
      surahs.value = data.chapters || []
      juzRefs.value = data.juzs?.references || []
      pageRefs.value = data.pages?.references || []

      const qSurah = Number(route.query.surah)
      const qAyah = Number(route.query.ayah)

      if (qSurah >= 1 && qSurah <= 114) {
        selectedChapter.value = qSurah
        if (qAyah >= 1) pendingScrollVerse.value = qAyah
      } else {
        const saved = await resumePosition()
        resumed.value = saved
        // A surah tapped while the account answered wins.
        if (!selectedChapter.value) {
          if (saved) pendingScrollVerse.value = saved.verse
          selectedChapter.value = saved?.chapter || surahs.value[0]?.chapter
        }
      }
      // A Mushaf reader opens on the page of the linked or saved place, not on page 1.
      if (readView.value === 'mushaf' && !route.query.page) {
        mushafPage.value = pageForLocation(selectedChapter.value, pendingScrollVerse.value || 1)
      }
    } catch {
      infoError.value = t('quran.loadError')
    } finally {
      infoLoading.value = false
    }
  }

  let translationRequest = 0

  /** Fills the translation only, so the Arabic and the recitation carry on. */
  async function loadTranslation() {
    const chapter = selectedChapter.value
    const request = ++translationRequest
    const isCurrent = () => request === translationRequest && selectedChapter.value === chapter
    // The old language must not stay up under the new one.
    translationMap.value = {}
    translationError.value = ''
    if (!chapter || !showTranslation.value) return
    const edition = QURAN_EDITIONS[translationLang.value] || QURAN_EDITIONS.en
    try {
      const payload = await quranApi.getChapter(edition.id, chapter)
      if (isCurrent()) translationMap.value = chapterToMap(payload)
    } catch {
      if (isCurrent()) translationError.value = t('quran.translationError')
    }
  }

  let ayahRequest = 0

  async function loadAyahs() {
    const chapter = selectedChapter.value
    if (!chapter) return
    const request = ++ayahRequest
    const isCurrent = () => request === ayahRequest && selectedChapter.value === chapter
    stopAudio()
    chapterTiming.value = null
    tafsirMap.value = {}
    ayahLoading.value = true
    ayahError.value = ''
    try {
      // Waited for together, so the ayah scrolled to does not move when the translation lands.
      const [ar] = await Promise.all([
        quranApi.getChapter(QURAN_EDITIONS.ar.id, chapter),
        loadTranslation(),
      ])
      if (!isCurrent()) return
      arabicMap.value = chapterToMap(ar)
      // The rows must be on the page before one of them is scrolled to.
      ayahLoading.value = false

      if (modes.wordSync && modes.player) {
        ensureChapterTiming()
      }

      const scrollTo = pendingScrollVerse.value
      pendingScrollVerse.value = null
      if (scrollTo) {
        await nextTick()
        if (!isCurrent()) return
        scrollToVerse(scrollTo)
        savePosition(chapter, scrollTo)
        if (modes.tafsir) loadTafsir(scrollTo)
      } else {
        // Behind the phone's surah list nothing has been read yet.
        if (!q.onList?.()) savePosition(chapter, 1)
        if (modes.tafsir) loadTafsir(1)
      }
    } catch {
      if (!isCurrent()) return
      ayahError.value = t('quran.loadError')
      arabicMap.value = {}
      translationMap.value = {}
    } finally {
      if (request === ayahRequest) ayahLoading.value = false
    }
  }

  /** `push` opens the reader from the phone's surah list; every later change replaces. */
  function selectChapter(n, { push = false, verse = null } = {}) {
    const same = n === selectedChapter.value
    const ayah = verse || (same && playingVerse.value) || 1
    if (!same && verse) pendingScrollVerse.value = verse
    selectedChapter.value = n
    // Reopening the surah from the list keeps the Mushaf page it was left on.
    if (inMushaf() && !(push && same && !verse)) {
      mushafPage.value = verse ? pageForLocation(n, verse) : firstPageOfChapter(pageRefs.value, n)
    }
    jumpJuz.value = null
    jumpPage.value = null
    if (push) syncShareQuery(ayah, { push })
    else syncShareQuery(ayah)
    if (push || verse) savePosition(n, ayah)
    // After the router has moved: the reader may have been hidden until now.
    if (same && verse) setTimeout(() => scrollToVerse(verse))
  }

  // Back and Forward move between surahs, so the reader follows the address.
  watch(() => q.route.query.surah, (value) => {
    if (q.route.path && q.route.path !== '/quran') return
    const n = Number(value)
    if (!(n >= 1 && n <= 114) || n === selectedChapter.value || !surahs.value.length) return
    const verse = Number(q.route.query.ayah) || null
    pendingScrollVerse.value = verse
    selectedChapter.value = n
    if (inMushaf()) mushafPage.value = Number(q.route.query.page) || pageForLocation(n, verse || 1)
  })

  /** What shows with the Arabic, as one choice. */
  const withArabic = computed({
    get() {
      if (modes.tafsir) return 'tafsir'
      return showTranslation.value ? translationLang.value : 'none'
    },
    set(value) {
      if (!['none', 'en', 'sw', 'tafsir'].includes(value)) return
      const lang = value === 'en' || value === 'sw' ? value : 'none'
      translationLang.value = lang
      modes.translation = lang !== 'none'
      modes.tafsir = value === 'tafsir'
      saveModes(modes)
      if (modes.tafsir && playingVerse.value) loadTafsir(playingVerse.value)
    },
  })

  watch(selectedChapter, () => loadAyahs())

  watch([translationLang, () => modes.translation], () => loadTranslation())

  return {
    readView,
    quranArSize,
    mushafPage,
    setReadView,
    stepQuranSize,
    setMushafPage,
    onSurahTouchStart,
    onSurahTouchEnd,
    jumpJuz,
    jumpPage,
    juzRefs,
    pageRefs,
    surahs,
    infoLoading,
    infoError,
    selectedChapter,
    ayahLoading,
    ayahError,
    translationError,
    withArabic,
    resumed,
    pageForLocation,
    juzAt: (chapter, verse) => juzForPosition(juzRefs.value, chapter, verse),
    verseCount,
    activeSurah,
    ayahs,
    filteredSurahs,
    goSurah,
    jumpToLocation,
    goJuz,
    goPage,
    loadInfo,
    loadAyahs,
    loadTranslation,
    selectChapter,
  }
}
