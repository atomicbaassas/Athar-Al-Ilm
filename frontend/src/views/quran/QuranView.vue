<template>
  <!-- Pattern: Split Pane -->
  <div class="quran-page overflow-x-clip" :class="{ 'quran-page--docked': reserveFloatingBottom }">
    <PageHeader :title="t('quran.title')">
      <template #tabs>
        <QuranTabs :active="experience" @select="setExperience" />
      </template>
    </PageHeader>

    <PageShell class="quran-shell">
      <p class="sr-only" role="status" aria-live="polite">{{ liveStatus }}</p>
      <p
        v-if="shareCopied"
        class="fixed left-1/2 top-24 z-[75] -translate-x-1/2 whitespace-nowrap rounded-full bg-navy px-4 py-2 text-sm font-medium text-on-navy shadow-lg"
        role="status"
      >{{ t('quran.shareCopied') }}</p>

      <div class="mt-2.5 flex flex-wrap items-start gap-x-12 gap-y-6 lg:mt-5">
        <SurahList />

        <section class="min-h-[45vh] min-w-0 flex-[2.6_1_320px]">
          <!-- Top selector bar only: Surah (mobile) and Reading translation. -->
          <div
            class="flex items-center gap-2"
            :class="experience === 'read' ? 'mb-2.5 lg:mb-3' : 'mb-2.5 lg:hidden'"
            v-show="!studioOwnsSurahPicker"
          >
            <div id="quran-surah-slot" class="flex min-w-0 flex-1 items-center lg:hidden" />
            <label v-if="experience === 'read'" for="quran-translation" class="sr-only">{{ t('quran.translation') }}</label>
            <select
              v-if="experience === 'read'"
              id="quran-translation"
              class="athar-control quran-select !h-11 !min-h-11 w-[116px] shrink-0 text-sm font-medium sm:w-44"
              :value="showTranslation ? translationLang : 'none'"
              @change="setTranslationLang($event.target.value)"
            >
              <option value="en" lang="en">English</option>
              <option value="sw" lang="sw">Kiswahili</option>
              <option value="none">{{ t('quran.arabicOnly') }}</option>
            </select>
          </div>
          <AtharLoader v-if="!selectedChapter && infoLoading" class="min-h-[300px]" :label="t('quran.loadingSurahs')" />
          <template v-else>
          <div v-if="showSurahHeader" class="flex min-h-11 items-center justify-between gap-2">
            <div class="flex min-w-0 items-baseline gap-2 overflow-hidden">
              <h2 class="shrink-0 text-xl font-medium leading-tight text-heading">
                <bdi>{{ activeSurah?.name || '' }}</bdi>
              </h2>
              <p v-if="activeSurah" class="shrink-0 text-xs text-body">
                {{ verseCount(activeSurah) }} {{ t('quran.ayahs') }}
              </p>
            </div>
            <div v-if="experience !== 'practice'" class="flex shrink-0 items-center">
              <button
                type="button"
                class="quran-snav"
                :aria-label="t('quran.prevSurah')"
                :disabled="selectedChapter <= 1"
                @click="goSurah(-1)"
              >
                <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
              </button>
              <button
                type="button"
                class="quran-snav"
                :aria-label="t('quran.nextSurah')"
                :disabled="selectedChapter >= 114"
                @click="goSurah(1)"
              >
                <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>
          </div>

          <!-- Spacious in-page large player for Listening & Learning: toggles/actions live inside it. -->
          <LargeAudioPlayer v-if="experience === 'learn' || experience === 'listen'" class="mt-3" />

          <!-- Reading-only strip: Cards/Mushaf, Tafsir (off by default) and size. -->
          <div v-if="experience === 'read'" class="mt-2 flex flex-nowrap items-center justify-between gap-2">
            <div
              class="inline-flex min-h-11 shrink-0 items-center rounded-control bg-panel p-0.5"
              role="tablist"
              :aria-label="t('quran.readView.label')"
            >
              <button
                v-for="view in READ_VIEWS"
                :key="view"
                type="button"
                role="tab"
                class="read-seg-btn min-h-11 shrink-0 rounded-control px-2.5 font-medium"
                :class="readView === view ? 'bg-card font-semibold text-heading shadow-xs' : 'text-body'"
                :aria-selected="readView === view"
                @click="setReadView(view)"
              >
                {{ view === 'cards' ? t('quran.cardsShort') : t('quran.readView.mushaf') }}
              </button>
            </div>

            <div class="ms-auto flex shrink-0 flex-nowrap items-center gap-1.5">
              <button
                v-if="readView !== 'mushaf'"
                type="button"
                class="min-h-11 min-w-11 shrink-0 rounded-control border-b-2 px-2 text-sm font-medium"
                :class="modes.tafsir ? 'border-highlight text-heading' : 'border-transparent text-body'"
                :aria-pressed="modes.tafsir"
                @click="toggleMode('tafsir')"
              >
                {{ t('quran.tafsir.label') }}
              </button>
              <div class="inline-flex h-11 shrink-0 items-center rounded-control bg-panel text-heading" dir="ltr" role="group" :aria-label="t('quran.arabicSize')">
                <button
                  type="button"
                  class="size-step inline-flex h-11 w-11 items-center justify-center rounded-control text-sm font-semibold text-body hover:text-heading disabled:opacity-35"
                  :disabled="quranArSize === 0"
                  :aria-label="t('quran.smallerText')"
                  @click="stepQuranSize(-1)"
                >A−</button>
                <button
                  type="button"
                  class="size-step inline-flex h-11 w-11 items-center justify-center rounded-control text-sm font-semibold text-body hover:text-heading disabled:opacity-35"
                  :disabled="quranArSize === 2"
                  :aria-label="t('quran.largerText')"
                  @click="stepQuranSize(1)"
                >A+</button>
              </div>
            </div>
          </div>

          <!-- The heading and its buttons stay put while another surah opens. -->
          <AtharLoader
            v-if="ayahLoading"
            class="mt-2 min-h-[300px]"
            :label="t('quran.loadingSurah', { name: activeSurah?.name || selectedChapter })"
          />
          <p v-else-if="ayahError" role="alert" class="mt-3 rounded-control bg-danger-bg px-5 py-4 text-sm text-danger">
            {{ ayahError }}
          </p>
          <template v-else>
            <p v-if="audioError" class="mt-3 text-sm text-danger" role="alert">{{ audioError }}</p>
            <p v-if="timingError" class="mt-3 text-sm text-warn">{{ timingError }}</p>
            <p v-if="translationError" class="mt-3 text-sm text-danger" role="alert">{{ translationError }}</p>

            <PracticePanel v-if="experience === 'practice'" />
            <MushafPage
              v-else-if="experience === 'read' && readView === 'mushaf'"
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
            <ol
              v-else-if="showExternalAyahList"
              class="quran-ayahs mt-4 touch-pan-y"
              @touchstart.passive="experience === 'read' && onSurahTouchStart($event)"
              @touchend.passive="experience === 'read' && onSurahTouchEnd($event)"
            >
              <AyahCard v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" />
            </ol>
          </template>
          </template>
        </section>
      </div>
    </PageShell>

    <PlayerDock v-if="modes.player && experience !== 'learn' && experience !== 'listen'" />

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
.quran-shell { padding-top: 0.75rem; padding-bottom: 4rem; }
.quran-page--docked .quran-shell { padding-bottom: calc(7.5rem + env(safe-area-inset-bottom)); }
.quran-select {
  padding-inline-start: 0.625rem;
  padding-inline-end: 1.85rem !important;
  font-size: 1rem;
  text-overflow: ellipsis;
}
.quran-snav {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-panel disabled:opacity-35;
  border: 1px solid transparent;
}
.quran-snav:hover { border-color: rgb(var(--divider)); }
.read-seg-btn { font-size: 0.875rem; }
</style>

<script setup>
import { computed, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import MushafPage from './MushafPage.vue'
import QuranTabs from './QuranTabs.vue'
import SurahList from './SurahList.vue'
import AyahCard from './AyahCard.vue'
import PracticePanel from './PracticePanel.vue'
import PlayerDock from './PlayerDock.vue'
import LargeAudioPlayer from './LargeAudioPlayer.vue'
import { studioSurface } from './studioSurface'
import { useQuranAudio, useQuranPlayback } from './useQuranAudio'
import { useQuranNavigation } from './useQuranNavigation'
import { useQuranPractice } from './useQuranPractice'
import { useQuranShare } from './useQuranShare'
import { useRoute, useRouter } from 'vue-router'
import {
  loadSavedExperience,
  loadSavedModes,
  loadSavedReciterId,
  loadSavedTranslation,
  modesForExperience,
  QURAN_EXPERIENCES,
  QURAN_RECITERS,
  resolveInitialModes,
  saveExperience,
  saveModes,
  saveReciterId,
  saveTranslation,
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
const TOGGLEABLE_MODES = ['player', 'wordSync', 'tafsir', 'compact']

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

// Only Word highlight persists per tab: Tafsir always boots OFF and Studio owns player visibility.
function overridesForTab(exp) {
  const patch = tabOverrides.value[exp]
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
const queryTab = QURAN_EXPERIENCES.includes(route.query.tab) ? route.query.tab : null
const queryMode = QURAN_EXPERIENCES.includes(route.query.mode) ? route.query.mode : null
const bootResolved = resolveInitialModes(loadSavedExperience(), loadSavedModes())
const initialExperience = queryTab || queryMode || bootResolved.experience
const modes = reactive(modesWithOverrides(initialExperience))
const experience = ref(initialExperience)
saveModes(modes)
saveExperience(experience.value)

const translationLang = ref(loadSavedTranslation())
const reciterId = ref(loadSavedReciterId())
const showTranslation = computed(() => Boolean(modes.translation) && translationLang.value !== 'none')
const optionsOpen = ref(false)

// One bag shared by the reader composables and child components.
const q = {
  t, locale, route, router, modes, experience, translationLang, reciterId, showTranslation, optionsOpen,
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
  READ_VIEWS,
  readView,
  quranArSize,
  mushafPage,
  setReadView,
  stepQuranSize,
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
  playVerse,
  onTimeUpdate,
  toggleStickyPlay,
  stepAyah,
  onAudioEnded,
  onAudioError,
  loadTafsir,
  infoLoading,
  dockToolsOpen,
} = q
if (route.query.page) mushafPage.value = Number(route.query.page) || 1

const showSurahHeader = computed(() => (
  experience.value === 'read'
  || experience.value === 'practice'
  || ((experience.value === 'learn' || experience.value === 'listen') && studioSurface[experience.value] === 'mini')
))
const studioOwnsSurahPicker = computed(() => (
  (experience.value === 'learn' || experience.value === 'listen')
  && studioSurface[experience.value] !== 'mini'
))
const showExternalAyahList = computed(() => (
  experience.value === 'read'
  || ((experience.value === 'learn' || experience.value === 'listen') && studioSurface[experience.value] === 'mini')
))
const reserveFloatingBottom = computed(() => (
  (modes.player && experience.value !== 'learn' && experience.value !== 'listen')
  || ((experience.value === 'learn' || experience.value === 'listen') && studioSurface[experience.value] === 'mini')
))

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

function setExperience(exp, { fromRoute = false } = {}) {
  if (!QURAN_EXPERIENCES.includes(exp)) return
  const wasPractice = experience.value === 'practice'
  experience.value = exp
  saveExperience(exp)
  const showedTranslation = modes.translation
  applyModePatch(modesWithOverrides(exp))
  optionsOpen.value = false
  // Repeat range belongs to Studio playback, never recitation practice or a fresh tab entry.
  q.setRepeatMode?.('off')
  if (wasPractice || exp !== 'practice') resetPracticeState()
  if (exp === 'practice') {
    practicePhase.value = 'idle'
    practiceError.value = ''
  }
  // Reading has no player, and moving to or from Listening starts quiet: a recitation queued there
  // must not run on into Practice.
  if (!modes.player || modes.translation !== showedTranslation) stopAudio()
  if (modes.tafsir && playingVerse.value) loadTafsir(playingVerse.value)
  if (fromRoute) return
  const query = { ...route.query, tab: exp }
  delete query.mode
  if (!(exp === 'read' && readView.value === 'mushaf')) delete query.page
  safeReplace(query)
}

function toggleMode(key) {
  if (!TOGGLEABLE_MODES.includes(key)) return
  modes[key] = !modes[key]
  saveModes(modes)
  if (key === 'wordSync') {
    tabOverrides.value = {
      ...tabOverrides.value,
      [experience.value]: { ...overridesForTab(experience.value), wordSync: Boolean(modes[key]) },
    }
    try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(tabOverrides.value)) } catch { /* ignore */ }
  }
  if (key === 'player' && !modes.player) stopAudio()
  if (key === 'wordSync' && isPlaying.value && playingVerse.value) {
    chapterTiming.value = null
    playVerse(playingVerse.value, { queue: queueMode.value })
  }
  if (key === 'tafsir' && modes.tafsir && playingVerse.value) {
    loadTafsir(playingVerse.value)
  }
}

function setTranslationLang(lang) {
  translationLang.value = lang
  modes.translation = lang !== 'none'
  saveModes(modes)
}

watch(() => route.query.tab, (val) => {
  if (QURAN_EXPERIENCES.includes(val) && val !== experience.value) setExperience(val, { fromRoute: true })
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
    if (optionsOpen.value) {
      optionsOpen.value = false
      closed = true
    }
    if (closed) return
  }
  if (e.target?.closest?.('[role="menu"], [role="menuitem"], [role="menuitemradio"]')) return
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return
  if (experience.value === 'practice') return
  if (e.code === 'Space' && modes.player) {
    if (e.target?.closest?.('button, [role="button"]')) return
    e.preventDefault()
    toggleStickyPlay()
    return
  }
  const canStep = modes.player && !(experience.value === 'read' && readView.value === 'mushaf')
  if (!canStep) return
  if (e.code === 'ArrowLeft') {
    e.preventDefault()
    stepAyah(-1)
  } else if (e.code === 'ArrowRight') {
    e.preventDefault()
    stepAyah(1)
  }
}

watch(reciterId, (id) => {
  saveReciterId(id)
  chapterTiming.value = null
  if (isPlaying.value && playingVerse.value) {
    playVerse(playingVerse.value, { queue: queueMode.value })
  }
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
  window.removeEventListener('keydown', onKeydown)
})
</script>
