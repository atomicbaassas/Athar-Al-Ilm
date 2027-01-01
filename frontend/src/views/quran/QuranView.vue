<template>
  <!-- Pattern: Split Pane -->
  <div class="quran-page overflow-x-clip" :class="{ 'quran-page--docked': modes.player }">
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
      <!-- Reader toolbar aligned over the reader column (mobile Surah slot, translation, settings). -->
      <div class="mb-2.5 flex items-center gap-2 lg:mb-3">
        <div id="quran-surah-slot" class="flex min-w-0 flex-1 lg:hidden" />
        <select
          id="quran-reciter"
          v-model="reciterId"
          class="athar-control quran-select !h-11 !min-h-11 w-auto min-w-[180px] max-w-[280px] shrink font-normal"
          :class="showInlineReciter ? 'hidden lg:block' : 'hidden'"
          :aria-label="t('quran.reciterLabel')"
        >
          <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
            {{ locale === 'ar' ? r.labelAr : r.label }}
          </option>
        </select>

        <label v-if="experience !== 'practice'" for="quran-translation" class="sr-only">{{ t('quran.translation') }}</label>
        <select
          v-if="experience !== 'practice'"
          id="quran-translation"
          class="athar-control quran-select !h-11 !min-h-11 w-[116px] shrink-0 text-sm font-medium sm:w-44"
          :value="showTranslation ? translationLang : 'none'"
          @change="setTranslationLang($event.target.value)"
        >
          <option value="en" lang="en">English</option>
          <option value="sw" lang="sw">Kiswahili</option>
          <option value="none">{{ t('quran.arabicOnly') }}</option>
        </select>

        <button
          v-if="optionsAvailable"
          type="button"
          class="athar-btn-secondary !h-11 !min-h-11 !w-11 shrink-0 !px-0"
          :class="optionsOpen ? '!border-highlight text-heading' : ''"
          :aria-expanded="optionsOpen ? 'true' : 'false'"
          :aria-label="t('quran.displaySettings')"
          :title="t('quran.displaySettings')"
          @click="optionsOpen = !optionsOpen"
        >
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
      </div>

      <div
        v-if="optionsOpen && optionsAvailable"
        class="mt-3 rounded-xl border border-divider bg-card p-3.5"
        role="group"
        :aria-label="t('quran.displaySettings')"
      >
        <label v-if="modes.player" class="mb-3 block text-xs font-medium text-body lg:hidden">
          {{ t('quran.reciterLabel') }}
          <select id="quran-reciter-mobile" v-model="reciterId" class="athar-control quran-select mt-1 block font-normal">
            <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
              {{ locale === 'ar' ? r.labelAr : r.label }}
            </option>
          </select>
        </label>
        <div v-if="modeOptions.length" class="flex flex-wrap items-center gap-2">
          <button
            v-for="m in modeOptions"
            :key="m.key"
            type="button"
            class="athar-chip"
            :class="modes[m.key] ? 'athar-chip--on' : ''"
            :aria-pressed="modes[m.key] ? 'true' : 'false'"
            :title="m.key === 'wordSync' ? t('quran.modes.wordSyncHint') : undefined"
            @click="toggleMode(m.key)"
          >
            {{ m.label }}
          </button>
        </div>
      </div>
          <AtharLoader v-if="!selectedChapter && infoLoading" class="min-h-[300px]" :label="t('quran.loadingSurahs')" />
          <template v-else>
          <div class="flex min-h-11 items-center justify-between gap-2">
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

          <!-- Study strip (Row 2): view / play / tafsir and Arabic size on one compact non-wrapping line. -->
          <div v-if="experience !== 'practice'" class="mt-2 flex flex-nowrap items-center justify-between gap-2">
            <div
              v-if="experience === 'read'"
              class="inline-flex min-h-11 shrink-0 items-center rounded-xl bg-panel p-0.5"
              role="tablist"
              :aria-label="t('quran.readView.label')"
            >
              <button
                v-for="view in READ_VIEWS"
                :key="view"
                type="button"
                role="tab"
                class="read-seg-btn min-h-11 shrink-0 rounded-lg px-2.5 font-medium"
                :class="readView === view ? 'bg-card font-semibold text-heading shadow-sm' : 'text-body'"
                :aria-selected="readView === view"
                @click="setReadView(view)"
              >
                {{ view === 'cards' ? t('quran.cardsShort') : t('quran.readView.mushaf') }}
              </button>
            </div>
            <button
              v-else
              type="button"
              class="athar-btn-main inline-flex !min-h-11 shrink-0 items-center !gap-2 !px-3.5 font-medium"
              @click="toggleStickyPlay"
            >
              <i :class="['pi', isPlaying ? 'pi-pause' : 'pi-play']" aria-hidden="true" />
              {{ isPlaying ? t('quran.pause') : t('quran.playSurah') }}
            </button>

            <div class="ms-auto flex shrink-0 flex-nowrap items-center gap-1.5">
              <button
                v-if="(experience === 'read' && readView !== 'mushaf') || experience === 'learn'"
                type="button"
                class="min-h-11 min-w-11 shrink-0 rounded-lg border-b-2 px-2 text-sm font-medium"
                :class="modes.tafsir ? 'border-highlight text-heading' : 'border-transparent text-body'"
                :aria-pressed="modes.tafsir"
                @click="toggleMode('tafsir')"
              >
                {{ t('quran.tafsir.label') }}
              </button>
              <div class="inline-flex h-11 shrink-0 items-center rounded-xl bg-panel text-heading" dir="ltr" role="group" :aria-label="t('quran.arabicSize')">
                <button
                  type="button"
                  class="size-step inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-semibold text-body hover:text-heading disabled:opacity-35"
                  :disabled="quranArSize === 0"
                  :aria-label="t('quran.smallerText')"
                  @click="stepQuranSize(-1)"
                >A−</button>
                <button
                  type="button"
                  class="size-step inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-semibold text-body hover:text-heading disabled:opacity-35"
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
          <p v-else-if="ayahError" role="alert" class="mt-3 rounded-lg bg-danger-bg px-5 py-4 text-sm text-danger">
            {{ ayahError }}
          </p>
          <template v-else>
            <p v-if="audioError" class="mt-3 text-sm text-danger" role="alert">{{ audioError }}</p>
            <p v-if="timingError" class="mt-3 text-sm text-warn">{{ timingError }}</p>

            <PracticePanel v-if="experience === 'practice'" />
            <template v-else>
              <MushafPage
                v-if="experience === 'read' && readView === 'mushaf'"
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
                v-else
                class="quran-ayahs mt-2 touch-pan-y"
                @touchstart.passive="experience === 'read' && onSurahTouchStart($event)"
                @touchend.passive="experience === 'read' && onSurahTouchEnd($event)"
              >
                <AyahCard v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" />
              </ol>
            </template>
          </template>
          </template>
        </section>
      </div>
    </PageShell>

    <PlayerDock />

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
const MODE_KEYS = ['player', 'wordSync', 'tafsir', 'translation', 'compact']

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

function modesWithOverrides(exp) {
  const base = modesForExperience(exp)
  const patch = tabOverrides.value[exp]
  if (!patch || typeof patch !== 'object') return base
  const clean = {}
  for (const key of MODE_KEYS) {
    if (typeof patch[key] === 'boolean') clean[key] = patch[key]
  }
  return { ...base, ...clean }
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
  goSurah,
  loadInfo,
  loadAyahs,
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
mushafPage.value = Number(route.query.page) || 1

const optionsAvailable = computed(() => (
  experience.value !== 'read' && experience.value !== 'practice'
))

const showInlineReciter = computed(() => (
  modes.player && experience.value !== 'read' && experience.value !== 'practice'
))

const modeOptions = computed(() => {
  const player = { key: 'player', label: t('quran.modes.player') }
  const wordSync = { key: 'wordSync', label: t('quran.modes.wordSync') }
  if (experience.value === 'practice') return []
  if (experience.value === 'read') return [player]
  return [wordSync, player]
})

const visibleReciters = computed(() => QURAN_RECITERS)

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

function setExperience(exp) {
  if (!QURAN_EXPERIENCES.includes(exp)) return
  experience.value = exp
  saveExperience(exp)
  applyModePatch(modesWithOverrides(exp))
  optionsOpen.value = false
  if (exp !== 'practice') resetPracticeState()
  else {
    practicePhase.value = 'idle'
    practiceError.value = ''
  }
  if (!modes.player) stopAudio()
  if (modes.tafsir && playingVerse.value) loadTafsir(playingVerse.value)
  const query = { ...route.query, tab: exp }
  delete query.mode
  if (!(exp === 'read' && readView.value === 'mushaf')) delete query.page
  safeReplace(query)
}

function toggleMode(key) {
  modes[key] = !modes[key]
  saveModes(modes)
  const current = tabOverrides.value[experience.value] || {}
  tabOverrides.value = {
    ...tabOverrides.value,
    [experience.value]: { ...current, [key]: Boolean(modes[key]) },
  }
  try { localStorage.setItem(OVERRIDES_KEY, JSON.stringify(tabOverrides.value)) } catch { /* ignore */ }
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

watch(optionsAvailable, (available) => {
  if (!available) optionsOpen.value = false
})

watch(() => route.query.tab, (val) => {
  if (QURAN_EXPERIENCES.includes(val) && val !== experience.value) setExperience(val)
})

// Used by the child components.
Object.assign(q, {
  setExperience,
  setTranslationLang,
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
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return
  if (experience.value === 'practice') return
  if (e.code === 'Space' && modes.player) {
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

watch([selectedChapter, translationLang, () => modes.translation], () => {
  loadAyahs()
})

watch(playingVerse, (verse) => {
  if (verse != null && selectedChapter.value) {
    savePosition(selectedChapter.value, verse)
  }
})

onMounted(() => {
  if (route.query.mode || route.query.tab !== experience.value) {
    const query = { ...route.query, tab: experience.value }
    delete query.mode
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
