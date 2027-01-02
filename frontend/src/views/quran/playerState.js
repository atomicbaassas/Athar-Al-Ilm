import { computed, inject, ref, unref } from 'vue'
import { useI18n } from 'vue-i18n'

const KEY = 'athar-quran-player'

// A saved 'open' comes back as the bar, so a reload never covers the page.
function saved() {
  try {
    return sessionStorage.getItem(KEY) === 'hidden' ? 'hidden' : 'normal'
  } catch {
    return 'normal'
  }
}

/** 'hidden' (a thin line), 'normal' (the bar) or 'open' (the full screen), kept for the visit. */
export const playerState = ref(saved())
/** What the open player was opened from, and closes back to. */
export const openedFrom = ref(playerState.value)

export function setPlayerState(next) {
  const state = ['hidden', 'normal', 'open'].includes(next) ? next : 'normal'
  if (state === 'open' && playerState.value !== 'open') openedFrom.value = playerState.value
  playerState.value = state
  try { sessionStorage.setItem(KEY, state) } catch { /* private mode */ }
}

export const closePlayer = () => setPlayerState(openedFrom.value)

/** Solid shapes on an 18 by 18 grid: PrimeIcons has only outlined ones. */
export const ICONS = {
  play: 'M4 2.5v13L15 9z',
  pause: 'M3.5 2h4v14h-4zM10.5 2h4v14h-4z',
  previous: 'M3 2.5h2v13H3zM16 2.5v13L6 9z',
  next: 'M13 2.5h2v13h-2zM2 2.5v13L12 9z',
}

/** What the player's parts read from the quranReader bag, and the actions they share. */
export function usePlayer() {
  const bag = inject('quranReader')
  const { t, locale } = useI18n({ useScope: 'global' })

  const ayahs = computed(() => unref(bag.ayahs) || [])
  const total = computed(() => ayahs.value.length)
  const playingVerse = computed(() => unref(bag.playingVerse))
  // Nothing recited yet: the first ayah, which is where Play starts.
  const index = computed(() => Math.max(0, ayahs.value.findIndex(a => a.verse === playingVerse.value)))
  const ayah = computed(() => ayahs.value[index.value] || null)
  const isPlaying = computed(() => Boolean(unref(bag.isPlaying)))
  const progress = computed(() => Math.min(100, Math.max(0, Number(unref(bag.progressPct)) || 0)))
  const surahName = computed(() => {
    const surah = unref(bag.activeSurah)
    const name = locale.value === 'ar' ? surah?.arabicname : surah?.name || surah?.englishname
    return name || String(unref(bag.selectedChapter) || '')
  })
  const speed = computed(() => Number(unref(bag.playbackSpeed)) || 1)

  const repeatMode = computed(() => unref(bag.repeatMode) || 'off')
  const repeatLabel = computed(() => {
    if (repeatMode.value === 'range') return t('quran.player.range', { start: bag.abLoop.start, end: bag.abLoop.end })
    if (repeatMode.value === 'ayah') return t('quran.repeatAyah')
    if (repeatMode.value === 'surah') return t('quran.repeatSurah')
    return t('quran.player.repeatOff')
  })
  // A range is set only in settings; from here it can only be switched off.
  const cycleRepeat = () => bag.setRepeatMode({ off: 'ayah', ayah: 'surah' }[repeatMode.value] || 'off')

  const atStart = computed(() => playingVerse.value != null && index.value === 0)
  const atEnd = computed(() => playingVerse.value != null && index.value === total.value - 1)

  function share() {
    bag.copyShare(ayah.value.verse)
    bag.syncShareQuery(ayah.value.verse)
  }

  return {
    bag, t, locale, ayahs, total, playingVerse, index, ayah, isPlaying, progress,
    surahName, speed, repeatMode, repeatLabel, cycleRepeat, atStart, atEnd, share,
  }
}
