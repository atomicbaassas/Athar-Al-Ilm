<template>
  <!-- Pattern: Split Pane -->
  <div
    class="quran-page min-h-screen overflow-x-hidden"
    :class="[
      modes.player
        ? 'pb-[calc(7rem+env(safe-area-inset-bottom))] sm:pb-28'
        : 'pb-10',
      `quran-page--${experience}`,
    ]"
  >
    <div class="max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-2 sm:pt-4 sm:pb-4">
      <div class="flex items-baseline justify-between gap-3 mb-4">
        <div class="min-w-0">
          <h1 class="text-xl sm:text-2xl font-semibold text-heading tracking-tight text-balance">
            {{ t('quran.title') }}
          </h1>
          <p class="mt-0.5 text-sm text-body max-w-lg text-pretty">
            {{ experienceHint }}
          </p>
        </div>
        <RouterLink
          to="/quran/dua"
          class="shrink-0 text-sm font-medium text-heading hover:text-heading min-h-11 min-w-11 justify-center inline-flex items-center"
        >
          {{ t('quran.dua.nav') }}
        </RouterLink>
      </div>

      <div
        class="w-full p-0.5 rounded-xl bg-panel flex gap-0.5"
        role="tablist"
        :aria-label="t('quran.experience.label')"
      >
        <button
          v-for="exp in experienceButtons"
          :key="exp.key"
          type="button"
          role="tab"
          class="flex-1 inline-flex items-center justify-center min-h-11 px-2 sm:px-3 rounded-lg text-sm font-medium
                 transition-colors duration-150 touch-manipulation"
          :class="experience === exp.key
            ? 'bg-card text-heading shadow-sm'
            : 'text-body hover:text-heading'"
          :aria-selected="experience === exp.key ? 'true' : 'false'"
          @click="setExperience(exp.key)"
        >
          {{ exp.label }}
        </button>
      </div>
      <p v-if="experience === 'custom'" class="mt-2 text-sm text-warn">
        {{ t('quran.experience.customHint') }}
      </p>

      <div class="mt-4 flex items-end gap-2 min-w-0">
        <label v-if="modes.player" class="flex flex-col gap-1 min-w-0 flex-1">
          <span class="text-xs font-medium text-body">{{ t('quran.reciterLabel') }}</span>
          <div class="athar-control !p-0 flex items-center overflow-hidden">
            <select
              id="quran-reciter"
              v-model="reciterId"
              class="w-full min-h-11 bg-transparent border-0 text-base text-heading rounded-xl
                     px-3 focus:outline-none focus:ring-0 cursor-pointer"
            >
              <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
                {{ locale === 'ar' ? r.labelAr : r.label }}
              </option>
            </select>
          </div>
        </label>

        <button
          type="button"
          class="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl text-xs font-semibold
                 tracking-wide touch-manipulation shrink-0 transition-colors"
          :class="translationLang === 'none'
            ? 'border border-divider text-body hover:border-field hover:text-heading'
            : 'bg-navy text-on-navy'"
          :aria-label="`${translationToggleLabel}: ${translationToggleTitle}`"
          :aria-pressed="translationLang !== 'none' ? 'true' : 'false'"

          @click="cycleTranslationLang"
        >
          {{ translationToggleLabel }}
        </button>

        <button
          type="button"
          class="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-divider
                 text-body hover:border-field hover:text-heading touch-manipulation shrink-0"
          :class="optionsOpen ? 'border-field bg-highlight text-on-highlight' : ''"
          :aria-expanded="optionsOpen ? 'true' : 'false'"
          :aria-label="t('quran.optionsMore')"
          @click="optionsOpen = !optionsOpen"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
            <path d="M4 7h10M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM4 17h6M10 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM20 17h-6M20 7h-2" stroke-linecap="round" />
          </svg>
        </button>
      </div>

      <div
        v-if="optionsOpen"
        class="mt-3 p-3 rounded-2xl border border-divider bg-card/90"
        role="group"
        :aria-label="t('quran.modes.label')"
      >
        <div class="flex flex-wrap gap-2">
          <button
            v-for="m in modeButtons"
            :key="m.key"
            type="button"
            class="athar-chip"
            :class="modes[m.key] ? 'athar-chip--on' : ''"
            :aria-pressed="modes[m.key] ? 'true' : 'false'"
            @click="toggleMode(m.key)"
          >
            {{ m.label }}
          </button>
        </div>
        <p v-if="modes.wordSync && modes.player" class="mt-2 text-sm text-faint text-pretty">
          {{ t('quran.modes.wordSyncHint') }}
        </p>
      </div>
      <p class="sr-only" role="status" aria-live="polite">{{ liveStatus }}</p>
    </div>

    <div class="max-w-6xl mx-auto px-4 sm:px-6 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
      <SurahList />

      <section class="lg:col-span-8 xl:col-span-9 min-w-0">
        <div v-if="!selectedChapter" class="text-center py-24 text-faint">
          {{ t('quran.pickSurah') }}
        </div>
        <div v-else-if="ayahLoading" class="space-y-4">
          <div v-for="n in 6" :key="n" class="h-24 rounded-2xl bg-panel animate-pulse" />
        </div>
        <div v-else-if="ayahError" class="bg-danger-bg border border-danger/40 text-danger px-6 py-4 rounded-xl text-sm">
          {{ ayahError }}
        </div>
        <div v-else>
          <header class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-xl font-semibold text-heading truncate">
                {{ activeSurah?.englishname || activeSurah?.name }}
                <span class="ms-2 text-base font-normal text-body font-arabic" dir="rtl">{{ activeSurah?.arabicname }}</span>
              </h2>
              <p class="text-xs text-faint mt-0.5">
                {{ activeSurah?.revelation }} · {{ ayahs.length }} {{ t('quran.ayahs') }}
              </p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-divider
                       text-body hover:border-field hover:text-heading transition-colors touch-manipulation
                       disabled:opacity-40"
                :aria-label="t('quran.prevSurah')"
                :disabled="selectedChapter <= 1"
                @click="goSurah(-1)"
              >
                <svg class="w-4 h-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button
                type="button"
                class="inline-flex items-center justify-center min-h-11 min-w-11 rounded-xl border border-divider
                       text-body hover:border-field hover:text-heading transition-colors touch-manipulation
                       disabled:opacity-40"
                :aria-label="t('quran.nextSurah')"
                :disabled="selectedChapter >= 114"
                @click="goSurah(1)"
              >
                <svg class="w-4 h-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
            </div>
          </header>

          <p v-if="audioError" class="mb-4 text-sm text-danger">{{ audioError }}</p>
          <p v-if="timingError" class="mb-4 text-sm text-warn">{{ timingError }}</p>
          <p v-if="shareCopied" class="mb-4 text-sm text-heading" role="status">{{ t('quran.shareCopied') }}</p>

          <!-- Reading: ayah cards (Hadith-card style) or a printed Mushaf page -->
          <template v-if="experience === 'read'">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div class="inline-flex rounded-xl border border-divider bg-card p-1" role="tablist" :aria-label="t('quran.readView.label')">
                <button
                  v-for="view in READ_VIEWS"
                  :key="view"
                  type="button"
                  role="tab"
                  class="min-h-11 px-4 rounded-lg text-sm font-semibold touch-manipulation"
                  :class="readView === view ? 'bg-highlight text-on-highlight' : 'text-body hover:text-heading'"
                  :aria-selected="readView === view"
                  @click="setReadView(view)"
                >
                  {{ t(`quran.readView.${view}`) }}
                </button>
              </div>
              <div class="flex items-center rounded-xl border border-divider bg-card" role="group" :aria-label="t('quran.arabicSize')">
                <button type="button" class="min-h-11 min-w-11 px-2 text-xs font-semibold text-body hover:text-heading" :disabled="quranArSize === 0" @click="stepQuranSize(-1)" :aria-label="t('quran.smallerText')">A−</button>
                <span class="h-5 w-px bg-panel" aria-hidden="true" />
                <button type="button" class="min-h-11 min-w-11 px-2 text-sm font-semibold text-body hover:text-heading" :disabled="quranArSize === 2" @click="stepQuranSize(1)" :aria-label="t('quran.largerText')">A+</button>
              </div>
            </div>

            <div
              v-if="readView === 'cards'"
              class="space-y-4 touch-pan-y"
              @touchstart.passive="onSurahTouchStart"
              @touchend.passive="onSurahTouchEnd"
            >
              <AyahCard v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" />
            </div>

            <MushafPage
              v-else
              :page="mushafPage"
              :page-refs="pageRefs"
              :juz-refs="juzRefs"
              :surahs="surahs"
              :arabic-size="quranArSize"
              :translation-lang="translationLang === 'none' ? 'en' : translationLang"
              @update:page="setMushafPage"
            />
          </template>

          <!-- Learn / Listen / Custom cards -->
          <div v-else :class="modes.compact || experience === 'listen' ? 'space-y-1.5' : 'space-y-3'">
            <AyahCard v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" />
          </div>
        </div>
      </section>
    </div>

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
.quran-page {
  background: #f7faf8;
  -webkit-font-smoothing: antialiased;
}

.quran-page--read {
  background: linear-gradient(180deg, #f3f7f4 0%, #eef4f0 100%);
}
</style>

<script setup>
import { computed, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import MushafPage from './MushafPage.vue'
import SurahList from './SurahList.vue'
import AyahCard from './AyahCard.vue'
import PlayerDock from './PlayerDock.vue'
import { useQuranAudio, useQuranPlayback } from './useQuranAudio'
import { useQuranNavigation } from './useQuranNavigation'
import { useQuranPractice } from './useQuranPractice'
import { useQuranShare } from './useQuranShare'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import {
  experienceFromModes,
  loadSavedExperience,
  loadSavedModes,
  loadSavedReciterId,
  loadSavedTranslation,
  modesForExperience,
  QURAN_EDITIONS,
  QURAN_RECITERS,
  resolveInitialModes,
  saveExperience,
  saveModes,
  savePosition,
  saveReciterId,
  saveTranslation,
  wordSyncReciters,
} from '@/api/quran'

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
            { '@type': 'ListItem', position: 1, name: 'Athar Al \'Ilm', item: `${SEO_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: title, item: url },
          ],
        },
      ],
    },
  }
})

const boot = resolveInitialModes(loadSavedExperience(), loadSavedModes())
const modes = reactive({ ...boot.modes })
const experience = ref(boot.experience)
saveModes(modes)
saveExperience(experience.value)

const translationLang = ref(loadSavedTranslation())
const reciterId = ref(loadSavedReciterId())
const showTranslation = computed(() => translationLang.value !== 'none')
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
  activeReciter,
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
} = q
mushafPage.value = Number(route.query.page) || 1

const experienceButtons = computed(() => [
  { key: 'read', label: t('quran.experience.read') },
  { key: 'learn', label: t('quran.experience.learn') },
  { key: 'listen', label: t('quran.experience.listen') },
  { key: 'practice', label: t('quran.experience.practice') },
])

const experienceHint = computed(() => {
  if (experience.value === 'read') return t('quran.experience.readHint')
  if (experience.value === 'listen') return t('quran.experience.listenHint')
  if (experience.value === 'practice') return t('quran.experience.practiceHint')
  if (experience.value === 'custom') return t('quran.experience.customHint')
  return t('quran.experience.learnHint')
})

const modeButtons = computed(() => [
  { key: 'player', label: t('quran.modes.player') },
  { key: 'wordSync', label: t('quran.modes.wordSync') },
  { key: 'tafsir', label: t('quran.modes.tafsir') },
  // translation: owned by EN/SW/AR header toggle
  { key: 'compact', label: t('quran.modes.compact') },
])

const visibleReciters = computed(() =>
  modes.wordSync ? wordSyncReciters() : QURAN_RECITERS,
)

const translationToggleLabel = computed(() => {
  if (translationLang.value === 'sw') return 'SW'
  if (translationLang.value === 'none') return 'AR'
  return 'EN'
})

const translationToggleTitle = computed(() => {
  if (translationLang.value === 'sw') return QURAN_EDITIONS.sw.label
  if (translationLang.value === 'none') return t('quran.arabicOnly')
  return QURAN_EDITIONS.en.label
})

function applyModePatch(patch) {
  Object.assign(modes, patch)
  saveModes(modes)
}

function setExperience(exp) {
  experience.value = exp
  saveExperience(exp)
  applyModePatch(modesForExperience(exp))
  syncReciterForWordSync()
  if (exp !== 'practice') resetPracticeState()
  else {
    practicePhase.value = 'idle'
    practiceError.value = ''
  }
  if (!modes.player) stopAudio()
  if (modes.tafsir && playingVerse.value) loadTafsir(playingVerse.value)
}

function syncReciterForWordSync() {
  if (!modes.wordSync) return
  if (!activeReciter.value.wordSyncId) {
    reciterId.value = wordSyncReciters()[0]?.id || QURAN_RECITERS[0].id
    saveReciterId(reciterId.value)
  }
}

function toggleMode(key) {
  modes[key] = !modes[key]
  saveModes(modes)
  experience.value = experienceFromModes(modes)
  if (experience.value !== 'custom') saveExperience(experience.value)
  syncReciterForWordSync()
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
}

function cycleTranslationLang() {
  const order = ['en', 'sw', 'none']
  const idx = order.indexOf(translationLang.value)
  setTranslationLang(order[(idx < 0 ? 0 : idx + 1) % order.length])
}

// Used by the child components.
Object.assign(q, {
  visibleReciters, translationToggleLabel, translationToggleTitle, setExperience, toggleMode, cycleTranslationLang,
})
provide('quranReader', q)

function onKeydown(e) {
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return
  if (e.code === 'Space' && modes.player) {
    e.preventDefault()
    toggleStickyPlay()
    return
  }
  if ((e.code === 'ArrowLeft' || e.code === 'ArrowRight') && experience.value === 'read' && readView.value === 'mushaf') return
  if (e.code === 'ArrowLeft') {
    e.preventDefault()
    stepAyah(-1)
    return
  }
  if (e.code === 'ArrowRight') {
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
  syncReciterForWordSync()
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
