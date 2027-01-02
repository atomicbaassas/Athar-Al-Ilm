<template>
  <!-- Pattern: Split Pane. Below 1024px the surah list and the reader are two screens. -->
  <div
    ref="pageRef"
    class="quran-page overflow-x-clip"
    :class="[playerRoom, { [BESIDE_SETTINGS]: optionsOpen && playerState !== 'open' }]"
  >
    <p class="sr-only" role="status" aria-live="polite">{{ liveStatus }}</p>
    <p
      v-if="shareCopied"
      class="fixed left-1/2 top-24 z-[75] -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-4 py-2 text-sm font-medium text-on-navy shadow-lg"
      role="status"
    >{{ t('quran.shareCopied') }}</p>

    <PageShell class="!max-w-none !p-0">
      <div class="lg:flex lg:items-stretch">
        <QuranHome id="quran-list" class="lg:w-[330px] lg:shrink-0 lg:border-e lg:border-divider" :class="{ 'max-lg:hidden': !atHome }" />

        <section data-reader class="min-w-0 flex-1" :class="{ 'max-lg:hidden': atHome }">
          <ReaderBar v-if="selectedChapter" class="lg:hidden" />
          <div class="quran-shell mx-auto max-w-[1180px] px-gutter lg:px-11 lg:pt-5">
            <div data-title class="pt-3 lg:flex lg:min-h-[137px] lg:flex-wrap lg:items-start lg:justify-between lg:gap-3 lg:px-5 lg:pt-0">
              <div class="flex min-w-0 items-center gap-4 lg:pb-[22px]">
                <div v-if="activeSurah" aria-hidden="true" class="surah-arch hidden lg:flex">
                  <span class="font-arabic text-3xl/[1.7]" dir="rtl" lang="ar">{{ activeSurah.arabicname }}</span>
                </div>
                <div class="min-w-0">
                  <!-- The page's heading, unless the phone's surah list is what shows. -->
                  <component :is="mounted && !onList ? 'h1' : 'p'" class="surah-title text-4xl font-medium leading-[1.2] text-heading max-lg:sr-only">
                    <bdi>{{ surahTitle(activeSurah, locale) || t('quran.title') }}</bdi>
                  </component>
                  <p v-if="locale === 'en' && activeSurah?.englishname" class="mt-1 text-sm max-lg:hidden">{{ activeSurah.englishname }}</p>
                  <p v-if="facts" data-facts class="text-xs lg:text-sm">{{ facts }}</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 max-lg:hidden">
                <QuranTabs :active="experience" @select="setExperience" />
                <!-- The player's bar holds this button; hidden, it leaves the settings here. -->
                <button
                  v-if="experience === 'read' && (playerState === 'hidden' || !ayahs.length)"
                  type="button"
                  data-settings
                  class="quran-icon-btn"
                  :aria-label="t('quran.player.settings')"
                  :title="t('quran.player.settings')"
                  aria-haspopup="dialog"
                  :aria-expanded="optionsOpen ? 'true' : 'false'"
                  @click="optionsOpen = true"
                >
                  <i class="pi pi-sliders-h" aria-hidden="true" />
                </button>
              </div>
            </div>
            <AtharLoader v-if="!selectedChapter && infoLoading" class="min-h-[300px]" :label="t('quran.loadingSurahs')" />
            <p v-else-if="!selectedChapter && infoError" role="alert" class="mt-3 text-danger">{{ infoError }}</p>
            <template v-else>
              <!-- The heading and its buttons stay put while another surah opens. -->
              <AtharLoader
                v-if="ayahLoading"
                class="mt-2 min-h-[300px]"
                :label="t('quran.loadingSurah', { name: surahTitle(activeSurah, locale) || selectedChapter })"
              />
              <div v-else-if="ayahError" class="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-control bg-danger-bg px-5 py-4">
                <p role="alert" class="text-sm text-danger">{{ ayahError }}</p>
                <button type="button" data-retry class="athar-btn-secondary" @click="loadAyahs()">{{ t('quran.retry') }}</button>
              </div>
              <template v-else>
                <p v-if="audioError" class="mt-3 text-sm text-danger" role="alert">{{ audioError }}</p>
                <p v-if="timingError" class="mt-3 text-sm text-warn">{{ timingError }}</p>
                <div v-if="translationError" class="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <p class="text-sm text-danger" role="alert">{{ translationError }}</p>
                  <button type="button" data-retry class="athar-btn-secondary" @click="loadTranslation()">{{ t('quran.retry') }}</button>
                </div>

                <PracticePanel v-if="experience === 'practice'" />
                <template v-else-if="readView === 'mushaf'">
                  <!-- Behind the phone's surah list it would still turn its page on the arrow keys. -->
                  <MushafPage
                    v-if="!onList"
                    class="mt-3"
                    :page="mushafPage"
                    :page-refs="pageRefs"
                    :juz-refs="juzRefs"
                    :surahs="surahs"
                    :arabic-size="quranArSize"
                    :docked="modes.player"
                    :translation-lang="translationLang"
                    @update:page="setMushafPage"
                  />
                </template>
                <ol
                  v-else
                  ref="listRef"
                  class="quran-ayahs mt-4 touch-pan-y"
                  @touchstart.passive="onSurahTouchStart"
                  @touchend.passive="onSurahTouchEnd"
                >
                  <AyahRow v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" :current="playingVerse === ayah.verse" />
                </ol>
              </template>

              <nav v-if="experience === 'read'" class="mt-6 flex flex-wrap gap-3" :aria-label="t('quran.surahs')">
                <button type="button" class="athar-btn-secondary flex-1" :disabled="selectedChapter <= 1" @click="goSurah(-1)">
                  <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
                  {{ t('quran.prevSurah') }}
                </button>
                <button type="button" class="athar-btn-secondary flex-1" :disabled="selectedChapter >= 114" @click="goSurah(1)">
                  {{ t('quran.nextSurah') }}
                  <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
                </button>
              </nav>
            </template>
          </div>
        </section>
      </div>
    </PageShell>

    <!-- The phone's surah list keeps a player only once there is something to pause. -->
    <QuranPlayer v-if="experience === 'read'" :class="{ 'max-lg:hidden': atHome && playingVerse == null }" @settings="optionsOpen = true" />
    <PlayerDock v-else :class="{ 'max-lg:hidden': atHome && playingVerse == null }" />
    <ReaderSettings v-if="optionsOpen" :modal="playerState === 'open'" @close="optionsOpen = false" />

    <audio
      ref="audioEl"
      preload="none"
      class="hidden"
      @play="onAudioPlay"
      @pause="isPlaying = false"
      @ended="onAudioEnded"
      @error="onAudioError"
      @timeupdate="onTimeUpdate"
    />
  </div>
</template>

<style scoped>
@reference '../../assets/main.css';
.quran-shell { padding-bottom: calc(4rem + var(--player-room, 0px)); }
/* Practise scrolls its card into view: clear of the reader's bar, or of the site header. */
.quran-shell :deep(.target-card) { scroll-margin-top: 72px; }
.surah-arch {
  @apply h-[115px] w-[105px] shrink-0 items-center justify-center bg-band pt-3.5 text-highlight;
  border-radius: 60px 60px 8px 8px;
}
/* Room for what is fixed to the bottom, above the phone bar. */
.quran-page--bar { --player-room: 132px; }
.quran-page--line { --player-room: 54px; }
.quran-page--docked { --player-room: calc(3.5rem + env(safe-area-inset-bottom)); }
@media (min-width: 1024px) {
  .quran-page--bar { --player-room: 77px; }
  .quran-shell :deep(.target-card) { scroll-margin-top: calc(var(--quran-top, 0px) + 12px); }
  /* Beside the settings panel there is less room: a smaller arch keeps the sections on its row. */
  .quran-page--beside .quran-shell { padding-inline: 1.25rem; }
  .quran-page--beside .surah-arch { width: 84px; height: 92px; }
  .quran-page--beside .surah-title { @apply text-3xl; }
}
/* On a tall computer screen Practise's card is in view already: the title and sections stay. */
@media (min-width: 1024px) and (min-height: 800px) {
  .quran-shell :deep(.target-card) { scroll-margin-top: 24rem; }
}
.quran-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-panel;
}
</style>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import MushafPage from './MushafPage.vue'
import QuranTabs from './QuranTabs.vue'
import QuranHome from './QuranHome.vue'
import ReaderBar from './ReaderBar.vue'
import AyahRow from './AyahRow.vue'
import PracticePanel from './PracticePanel.vue'
import PlayerDock from './PlayerDock.vue'
import QuranPlayer from './QuranPlayer.vue'
import ReaderSettings from './ReaderSettings.vue'
import { playerState } from './playerState'
import { useVisibleTafsir } from './useVisibleTafsir'
import { useQuranAudio, useQuranPlayback } from './useQuranAudio'
import { useQuranNavigation } from './useQuranNavigation'
import { useQuranPractice } from './useQuranPractice'
import { useQuranShare } from './useQuranShare'
import { useRoute, useRouter } from 'vue-router'
import {
  experienceFrom,
  loadSavedExperience,
  loadSavedReciterId,
  loadSavedTranslation,
  modesForExperience,
  QURAN_EXPERIENCES,
  saveExperience,
  saveModes,
  saveReciterId,
  saveTranslation,
  surahTitle,
} from '@/api/quran'
import { savePosition } from '@/api/quranPosition'

const { t, locale } = useI18n({ useScope: 'global' })

const route = useRoute()
const router = useRouter()

useSeo(() => {
  const title = t('quran.title')
  const description = t('quran.subtitle')
  const url = `${SEO_ORIGIN}/quran`
  return {
    title,
    description,
    url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: title,
          description,
          url,
          inLanguage: ['en', 'ar', 'sw'],
          isPartOf: { '@id': `${SEO_ORIGIN}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Athar Al\'Ilm', item: `${SEO_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: title, item: url },
          ],
        },
      ],
    },
  }
})

const OVERRIDES_KEY = 'athar-quran-tab-overrides'
function loadTabOverrides() {
  if (typeof localStorage === 'undefined') return {}
  try {
    const parsed = JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}')
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
  } catch {
    return {}
  }
}

const tabOverrides = ref(loadTabOverrides())

// Only Word highlight persists per tab: Tafsir always boots off.
function overridesForTab(exp) {
  // Read was called Learning: a highlight switched off there stays off.
  const patch = tabOverrides.value[exp] ?? (exp === 'read' ? tabOverrides.value.learn : undefined)
  const clean = {}
  if (patch && typeof patch === 'object' && typeof patch.wordSync === 'boolean') {
    clean.wordSync = patch.wordSync
  }
  return clean
}

function modesWithOverrides(exp) {
  return { ...modesForExperience(exp), ...overridesForTab(exp) }
}

// Boot identity: ?tab= → legacy ?mode= → saved experience; per-tab overrides layer on top.
const initialExperience = experienceFrom(route.query.tab) || experienceFrom(route.query.mode) || loadSavedExperience()
const modes = reactive(modesWithOverrides(initialExperience))
const experience = ref(initialExperience)
saveModes(modes)
saveExperience(experience.value)

const translationLang = ref(loadSavedTranslation())
const reciterId = ref(loadSavedReciterId())
const showTranslation = computed(() => Boolean(modes.translation) && translationLang.value !== 'none')
const optionsOpen = ref(false)

// Below 1024px, /quran without a surah is the surah list and anything else the reader. CSS hides the
// other half, so the prerendered page does not move; `onList` is for what must really differ.
const atHome = computed(() => !route.query.surah && !route.query.page)
const mounted = ref(false)
const isWide = ref(false)
const onList = computed(() => mounted.value && atHome.value && !isWide.value)

// One bag shared by the reader composables and child components.
const q = {
  t, locale, route, router, modes, experience, translationLang, reciterId, showTranslation, optionsOpen,
  atHome, mounted, onList: () => onList.value,
}
Object.assign(q, useQuranPlayback(q))
Object.assign(q, useQuranNavigation(q))
Object.assign(q, useQuranShare(q))
Object.assign(q, useQuranPractice(q))
Object.assign(q, useQuranAudio(q))

const {
  audioEl,
  playingVerse,
  isPlaying,
  queueMode,
  audioError,
  timingError,
  chapterTiming,
  readView,
  quranArSize,
  mushafPage,
  setMushafPage,
  onSurahTouchStart,
  onSurahTouchEnd,
  juzRefs,
  pageRefs,
  surahs,
  selectedChapter,
  ayahLoading,
  ayahError,
  activeSurah,
  verseCount,
  ayahs,
  translationError,
  goSurah,
  loadInfo,
  loadAyahs,
  loadTranslation,
  shareCopied,
  practicePhase,
  practiceError,
  resetPracticeState,
  clearPracticeTimers,
  stopPracticeLevelMeter,
  stopPracticeSpeechRec,
  stopPracticeRecorder,
  liveStatus,
  onAudioPlay,
  stopAudio,
  changeReciter,
  playVerse,
  onTimeUpdate,
  toggleStickyPlay,
  stepAyah,
  onAudioEnded,
  onAudioError,
  loadTafsir,
  infoLoading,
  infoError,
  dockToolsOpen,
  pageForLocation,
  juzAt,
  scrollToVerse,
} = q
if (route.query.page) mushafPage.value = Number(route.query.page) || 1

// Room for the settings panel; below 1280px the surah list gives way to the ayat as well.
const BESIDE_SETTINGS = 'quran-page--beside lg:pe-[340px] lg:max-xl:[&_#quran-list]:hidden'

const listRef = ref(null)
useVisibleTafsir(listRef, q)

/** Ayat, page and juz of the place being read. A Mushaf page prints its own. */
const facts = computed(() => {
  const surah = activeSurah.value
  if (!surah) return ''
  const count = verseCount(surah)
  const verse = playingVerse.value || Number(route.query.ayah) || 1
  const page = pageForLocation(surah.chapter, verse)
  const juz = juzAt(surah.chapter, verse)
  return readView.value !== 'mushaf' && page && juz
    ? t('quran.surahFacts', { count, page, juz })
    : t('quran.ayahCount', { count })
})

const playerRoom = computed(() => {
  if (onList.value && playingVerse.value == null) return ''
  if (experience.value === 'practice') return 'quran-page--docked'
  return playerState.value === 'hidden' ? 'quran-page--line' : 'quran-page--bar'
})

// The settings panel of a computer screen stays clear of the site header and the player bar.
watch([optionsOpen, playerState], ([open, player], [, before]) => {
  // A panel beside the page would lie over the player that has just opened.
  if (open && player === 'open' && before !== 'open') {
    optionsOpen.value = false
    return
  }
  const root = document.documentElement.style
  if (!open || player === 'open') {
    root.removeProperty('--sheet-top')
    root.removeProperty('--sheet-bottom')
    return
  }
  const header = document.querySelector('#athar-app > header')
  root.setProperty('--sheet-top', `${header?.offsetHeight || 0}px`)
  root.setProperty('--sheet-bottom', `calc(${player === 'hidden' ? 54 : 77}px + env(safe-area-inset-bottom))`)
})

watch(onList, (list) => {
  if (list) {
    optionsOpen.value = false
    return
  }
  // The reader is back on screen: show what is being recited, once the router has scrolled.
  if (playingVerse.value != null) setTimeout(() => scrollToVerse(playingVerse.value))
})

const pageRef = ref(null)
let wideMedia = null

// The surah column sticks under the site header, which a phone does not show.
function measureHeader() {
  const header = document.querySelector('#athar-app > header')
  pageRef.value?.style.setProperty('--quran-top', `${header?.offsetHeight || 0}px`)
}

async function onWidth(event) {
  isWide.value = event.matches
  await nextTick()
  measureHeader()
}

function applyModePatch(patch) {
  Object.assign(modes, patch)
  saveModes(modes)
}

function safeReplace(query) {
  try {
    Promise.resolve(router.replace({ query })).catch(() => {})
  } catch {
    /* ignore */
  }
}

// Only a move between Read and Practise changes anything, and stops the recitation.
function setExperience(exp, { fromRoute = false } = {}) {
  if (!QURAN_EXPERIENCES.includes(exp) || exp === experience.value) return
  experience.value = exp
  saveExperience(exp)
  applyModePatch(modesWithOverrides(exp))
  optionsOpen.value = false
  // A repeat range set while reading never follows into recitation practice.
  q.setRepeatMode?.('off')
  resetPracticeState()
  stopAudio()
  if (fromRoute) return
  const query = { ...route.query, tab: exp }
  delete query.mode
  if (!(exp === 'read' && readView.value === 'mushaf')) delete query.page
  safeReplace(query)
}

function toggleMode(key) {
  if (key !== 'wordSync') return
  modes.wordSync = !modes.wordSync
  saveModes(modes)
  tabOverrides.value = {
    ...tabOverrides.value,
    [experience.value]: { ...overridesForTab(experience.value), wordSync: Boolean(modes.wordSync) },
  }
  try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(tabOverrides.value)) } catch { /* ignore */ }
  if (isPlaying.value && playingVerse.value) {
    chapterTiming.value = null
    playVerse(playingVerse.value, { queue: queueMode.value })
  }
}

function setTranslationLang(lang) {
  translationLang.value = lang
  modes.translation = lang !== 'none'
  saveModes(modes)
}

watch(() => route.query.tab, (val) => {
  const exp = experienceFrom(val)
  if (!exp) return
  setExperience(exp, { fromRoute: true })
  if (val !== exp) safeReplace({ ...route.query, tab: exp })
})

// Used by the child components.
Object.assign(q, {
  setExperience,
  setTranslationLang,
  toggleMode,
})
provide('quranReader', q)

function onKeydown(e) {
  if (e.code === 'Escape') {
    let closed = false
    if (dockToolsOpen.value) {
      dockToolsOpen.value = false
      closed = true
    }
    if (closed) return
  }
  // The settings handle their own keys: none of them plays or skips an ayah.
  if (optionsOpen.value && e.target?.closest?.('[role="dialog"]')) return
  if (e.target?.closest?.('[role="menu"], [role="menuitem"], [role="menuitemradio"]')) return
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return
  if (experience.value === 'practice') return
  // The phone's surah list starts nothing from the keyboard.
  if (onList.value && playingVerse.value == null && e.code !== 'Space') return
  if (e.code === 'Space' && modes.player) {
    if (e.target?.closest?.('button, [role="button"]')) return
    // Space scrolls, as on any page, until there is a recitation to play or pause.
    if (playerState.value !== 'open' && playingVerse.value == null) return
    e.preventDefault()
    toggleStickyPlay()
    return
  }
  // On a Mushaf page the arrows turn pages (MushafPage.vue), unless the open player covers it.
  const onMushaf = experience.value === 'read' && readView.value === 'mushaf' && playerState.value !== 'open'
  if (!modes.player || onMushaf) return
  if (e.code !== 'ArrowLeft' && e.code !== 'ArrowRight') return
  e.preventDefault()
  // The next ayah is the way the interface reads: left in Arabic.
  stepAyah((e.code === 'ArrowRight') === (document.documentElement.dir !== 'rtl') ? 1 : -1)
}

watch(reciterId, (id) => {
  saveReciterId(id)
  changeReciter()
})

watch(translationLang, (lang) => {
  saveTranslation(lang)
})

watch(playingVerse, (verse) => {
  if (verse != null && selectedChapter.value) {
    savePosition(selectedChapter.value, verse)
  }
})

onMounted(() => {
  wideMedia = window.matchMedia?.('(min-width: 1024px)')
  isWide.value = Boolean(wideMedia?.matches)
  wideMedia?.addEventListener?.('change', onWidth)
  mounted.value = true
  measureHeader()
  if (route.query.mode || route.query.tab !== experience.value || (!(experience.value === 'read' && readView.value === 'mushaf') && route.query.page)) {
    const query = { ...route.query, tab: experience.value }
    delete query.mode
    if (!(experience.value === 'read' && readView.value === 'mushaf')) delete query.page
    safeReplace(query)
  }
  loadInfo()
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  clearPracticeTimers()
  stopPracticeSpeechRec()
  stopPracticeLevelMeter()
  stopPracticeRecorder()
  stopAudio()
  wideMedia?.removeEventListener?.('change', onWidth)
  window.removeEventListener('keydown', onKeydown)
  document.documentElement.style.removeProperty('--sheet-top')
  document.documentElement.style.removeProperty('--sheet-bottom')
})
</script>
