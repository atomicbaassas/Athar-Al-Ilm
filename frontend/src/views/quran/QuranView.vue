<template>
  <!-- Pattern: Split Pane -->
  <div class="quran-page overflow-x-clip" :class="{ 'quran-page--docked': modes.player }">
    <PageHeader :title="t('quran.title')">
      <template #tabs>
        <QuranTabs :active="experience" @select="setExperience" />
      </template>
    </PageHeader>

    <PageShell class="quran-shell">
      <!-- One compact reader bar: surah picker · language · more modes (reciter sits here on wide screens / in options on phones). -->
      <div class="flex items-center gap-2">
        <div id="quran-surah-slot" class="flex min-w-0 flex-1 lg:hidden" />

        <template v-if="modes.player">
          <label for="quran-reciter" class="sr-only">{{ t('quran.reciterLabel') }}</label>
          <select id="quran-reciter" v-model="reciterId" class="athar-control quran-select hidden !h-11 !min-h-11 max-w-xs flex-1 font-normal lg:block">
            <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
              {{ locale === 'ar' ? r.labelAr : r.label }}
            </option>
          </select>
        </template>

        <label for="quran-translation" class="sr-only">{{ t('quran.translation') }}</label>
        <select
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
          type="button"
          class="athar-btn-secondary !h-11 !min-h-11 !w-11 shrink-0 !px-0"
          :class="optionsOpen ? '!border-highlight text-heading' : ''"
          :aria-expanded="optionsOpen ? 'true' : 'false'"
          :aria-label="t('quran.optionsMore')"
          :title="t('quran.optionsMore')"
          @click="optionsOpen = !optionsOpen"
        >
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
      </div>

      <div
        v-if="optionsOpen"
        class="mt-3 rounded-xl border border-divider bg-card p-3.5"
        role="group"
        :aria-label="t('quran.modes.label')"
      >
        <label v-if="modes.player" class="mb-3 block text-xs font-medium text-body lg:hidden">
          {{ t('quran.reciterLabel') }}
          <select id="quran-reciter-mobile" v-model="reciterId" class="athar-control quran-select mt-1 block font-normal">
            <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
              {{ locale === 'ar' ? r.labelAr : r.label }}
            </option>
          </select>
        </label>
        <div class="flex flex-wrap items-center gap-2">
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
          <RouterLink to="/quran/dua" class="athar-chip no-underline">
            {{ t('quran.dua.nav') }}
          </RouterLink>
        </div>
        <p v-if="modes.wordSync && modes.player" class="mt-2.5 text-sm text-body">
          {{ t('quran.modes.wordSyncHint') }}
        </p>
      </div>
      <p class="sr-only" role="status" aria-live="polite">{{ liveStatus }}</p>

      <div class="mt-2.5 flex flex-wrap items-start gap-x-12 gap-y-6 lg:mt-5">
        <SurahList />

        <section class="min-h-[45vh] min-w-0 flex-[2.6_1_320px]">
          <AtharLoader v-if="!selectedChapter && infoLoading" class="min-h-[300px]" :label="t('quran.loadingSurahs')" />
          <template v-else>
          <div class="flex min-h-11 items-center justify-between gap-2">
            <div class="flex min-w-0 items-baseline gap-2 overflow-hidden">
              <h2 class="shrink-0 text-xl font-medium leading-tight text-heading">
                <bdi>{{ activeSurah?.name || '' }}</bdi>
              </h2>
              <p v-if="activeSurah" class="min-w-0 text-xs text-body">
                <span class="sm:hidden">{{ verseCount(activeSurah) }} {{ t('quran.ayahs') }}</span>
                <span class="hidden sm:inline"><span dir="auto">{{ activeSurah.englishname }}</span> · {{ verseCount(activeSurah) }} {{ t('quran.ayahs') }}</span>
              </p>
            </div>
            <div class="flex shrink-0 items-center">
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

          <!-- The heading and its buttons stay put while another surah opens. -->
          <AtharLoader
            v-if="ayahLoading"
            class="min-h-[300px]"
            :label="t('quran.loadingSurah', { name: activeSurah?.name || selectedChapter })"
          />
          <p v-else-if="ayahError" role="alert" class="mt-3 rounded-lg bg-danger-bg px-5 py-4 text-sm text-danger">
            {{ ayahError }}
          </p>
          <template v-else>
            <p v-if="audioError" class="mt-3 text-sm text-danger" role="alert">{{ audioError }}</p>
            <p v-if="timingError" class="mt-3 text-sm text-warn">{{ timingError }}</p>
            <p v-if="shareCopied" class="mt-3 text-sm font-medium text-heading" role="status">{{ t('quran.shareCopied') }}</p>

            <!-- One quiet study strip: view / play and Arabic size on one compact line (no gradient of boxed buttons). -->
            <div class="mt-1 flex items-center justify-between gap-2">
              <div v-if="experience === 'read'" class="inline-flex min-h-11 items-center rounded-xl bg-panel p-0" role="tablist" :aria-label="t('quran.readView.label')">
                <button
                  v-for="view in READ_VIEWS"
                  :key="view"
                  type="button"
                  role="tab"
                  class="read-seg-btn min-h-11 rounded-lg font-medium"
                  :class="readView === view ? 'bg-card font-semibold text-heading shadow-sm' : 'text-body'"
                  :aria-selected="readView === view"
                  @click="setReadView(view)"
                >
                  {{ t(`quran.readView.${view}`) }}
                </button>
              </div>
              <button
                v-else-if="modes.player"
                type="button"
                class="athar-btn-main inline-flex !min-h-11 items-center !gap-2 !px-4 font-medium"
                @click="toggleStickyPlay"
              >
                <i :class="['pi', isPlaying ? 'pi-pause' : 'pi-play']" aria-hidden="true" />
                {{ isPlaying ? t('quran.pause') : t('quran.playSurah') }}
              </button>

              <div class="ms-auto flex items-center gap-1.5">
                <div class="inline-flex h-11 items-center rounded-xl bg-panel text-heading border border-transparent" dir="ltr" role="group" :aria-label="t('quran.arabicSize')">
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

            <!-- Reading: ayah rows or a printed Mushaf page -->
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
.read-seg-btn { font-size: 0.875rem; padding-inline: 0.875rem; }
@media (min-width: 640px) {
  .read-seg-btn { font-size: 0.9375rem; padding-inline: 1.125rem; }
}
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
  QURAN_RECITERS,
  reciterHasTiming,
  resolveInitialModes,
  saveExperience,
  saveModes,
  saveReciterId,
  saveTranslation,
  wordSyncReciters,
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

// "Practise" links ask for a mode; otherwise the last one used.
const boot = route.query.mode === 'practice'
  ? { experience: 'practice', modes: modesForExperience('practice') }
  : resolveInitialModes(loadSavedExperience(), loadSavedModes())
const modes = reactive({ ...boot.modes })
const experience = ref(boot.experience)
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

function applyModePatch(patch) {
  Object.assign(modes, patch)
  saveModes(modes)
}

function setExperience(exp) {
  experience.value = exp
  saveExperience(exp)
  applyModePatch(modesForExperience(exp))
  optionsOpen.value = false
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
  if (!reciterHasTiming(activeReciter.value)) {
    reciterId.value = wordSyncReciters()[0]?.id || QURAN_RECITERS[0].id
    saveReciterId(reciterId.value)
  }
}

function toggleMode(key) {
  modes[key] = !modes[key]
  saveModes(modes)
  // Tafsir is an add-on layer; it never strips the user's chosen Reading/Learning tab.
  if (key !== 'tafsir') {
    experience.value = experienceFromModes(modes)
    if (experience.value !== 'custom') saveExperience(experience.value)
  }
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
  saveModes(modes)
}

// Used by the child components.
Object.assign(q, {
  setExperience,
})
provide('quranReader', q)

function onKeydown(e) {
  const tag = (e.target?.tagName || '').toLowerCase()
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return
  if (e.code === 'Escape' && dockToolsOpen.value) {
    dockToolsOpen.value = false
    return
  }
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
