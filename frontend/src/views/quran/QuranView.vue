<template>
  <!-- Pattern: Split Pane -->
  <div class="quran-page overflow-x-clip">
    <PageHeader :title="t('quran.title')" :description="experienceHint">
      <template #tabs>
        <QuranTabs :active="experience" @select="setExperience" />
      </template>
    </PageHeader>

    <PageShell class="!pb-[60px] !pt-[30px]">
      <div class="flex flex-wrap items-end gap-3">
        <label v-if="modes.player" class="min-w-0 flex-[1_1_300px] font-medium text-heading">
          {{ t('quran.reciterLabel') }}
          <select id="quran-reciter" v-model="reciterId" class="athar-control mt-1.5 block font-normal">
            <option v-for="r in visibleReciters" :key="r.id" :value="r.id">
              {{ locale === 'ar' ? r.labelAr : r.label }}
            </option>
          </select>
        </label>
        <label class="flex-[0_1_220px] font-medium text-heading">
          {{ t('quran.translation') }}
          <select
            id="quran-translation"
            class="athar-control mt-1.5 block font-normal"
            :value="translationLang"
            @change="setTranslationLang($event.target.value)"
          >
            <option value="en" lang="en">English</option>
            <option value="sw" lang="sw">Kiswahili</option>
            <option value="none">{{ t('quran.arabicOnly') }}</option>
          </select>
        </label>
        <button
          type="button"
          class="athar-btn-secondary !w-[52px] !px-0"
          :class="optionsOpen ? '!border-highlight !bg-highlight !text-on-highlight' : ''"
          :aria-expanded="optionsOpen ? 'true' : 'false'"
          :aria-label="t('quran.optionsMore')"
          :title="t('quran.optionsMore')"
          @click="optionsOpen = !optionsOpen"
        >
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
        <RouterLink to="/quran/dua" class="athar-btn-secondary no-underline">{{ t('quran.dua.nav') }}</RouterLink>
      </div>

      <div
        v-if="optionsOpen"
        class="mt-3 rounded-lg border border-divider bg-card p-3"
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

      <div class="mt-[30px] flex flex-wrap items-start gap-x-14 gap-y-9">
        <SurahList />

        <section class="min-h-screen min-w-0 flex-[2.6_1_520px]">
          <AtharLoader v-if="infoLoading && !selectedChapter" :label="t('quran.loadingSurahs')" />
          <p v-else-if="!selectedChapter" class="py-24 text-center text-faint">
            {{ t('quran.pickSurah') }}
          </p>
          <div v-else>
            <header class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h2 class="min-w-0 text-3xl font-medium leading-tight text-heading" >
                <bdi>{{ [activeSurah?.name, activeSurah?.englishname].filter(Boolean).join(', ') }}</bdi>
              </h2>
              <div class="-my-2 flex items-center gap-2">
                <p v-if="activeSurah" class="me-2">{{ activeSurah.revelation }}, {{ verseCount(activeSurah) }} {{ t('quran.ayahs') }}</p>
                <button
                  type="button"
                  class="quran-round"
                  :aria-label="t('quran.prevSurah')"
                  :disabled="selectedChapter <= 1"
                  @click="goSurah(-1)"
                >
                  <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  class="quran-round"
                  :aria-label="t('quran.nextSurah')"
                  :disabled="selectedChapter >= 114"
                  @click="goSurah(1)"
                >
                  <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
                </button>
              </div>
            </header>

            <!-- The heading and its buttons stay put while another surah opens. -->
            <AtharLoader
              v-if="ayahLoading"
              :label="t('quran.loadingSurah', { name: activeSurah?.name || selectedChapter })"
            />
            <p v-else-if="ayahError" role="alert" class="mt-3.5 rounded-lg bg-danger-bg px-6 py-4 text-danger">
              {{ ayahError }}
            </p>
            <template v-else>
              <p v-if="audioError" class="mt-3 text-danger" role="alert">{{ audioError }}</p>
              <p v-if="timingError" class="mt-3 text-warn">{{ timingError }}</p>
              <p v-if="shareCopied" class="mt-3 text-heading" role="status">{{ t('quran.shareCopied') }}</p>

              <!-- Reading: ayah rows or a printed Mushaf page -->
              <div v-if="experience === 'read'" class="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                <div class="flex gap-2" role="tablist" :aria-label="t('quran.readView.label')">
                  <button
                    v-for="view in READ_VIEWS"
                    :key="view"
                    type="button"
                    role="tab"
                    class="athar-chip"
                    :class="readView === view ? 'athar-chip--on' : ''"
                    :aria-selected="readView === view"
                    @click="setReadView(view)"
                  >
                    {{ t(`quran.readView.${view}`) }}
                  </button>
                </div>
                <div class="flex gap-2" role="group" :aria-label="t('quran.arabicSize')">
                  <button type="button" class="athar-chip disabled:opacity-40" :disabled="quranArSize === 0" :aria-label="t('quran.smallerText')" @click="stepQuranSize(-1)">A−</button>
                  <button type="button" class="athar-chip disabled:opacity-40" :disabled="quranArSize === 2" :aria-label="t('quran.largerText')" @click="stepQuranSize(1)">A+</button>
                </div>
              </div>

              <MushafPage
                v-if="experience === 'read' && readView === 'mushaf'"
                class="mt-3.5"
                :page="mushafPage"
                :page-refs="pageRefs"
                :juz-refs="juzRefs"
                :surahs="surahs"
                :arabic-size="quranArSize"
                :docked="modes.player"
                :translation-lang="translationLang === 'none' ? 'en' : translationLang"
                @update:page="setMushafPage"
              />
              <ol
                v-else
                class="quran-ayahs mt-3.5 touch-pan-y"
                @touchstart.passive="experience === 'read' && onSurahTouchStart($event)"
                @touchend.passive="experience === 'read' && onSurahTouchEnd($event)"
              >
                <AyahCard v-for="ayah in ayahs" :key="ayah.verse" :ayah="ayah" />
              </ol>
            </template>
          </div>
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
.quran-page {
  --strong: var(--heading);
}
:global([data-theme='dark'] .quran-page) {
  --strong: 111 130 188; /* #6F82BC: the design's softer line in dark */
}
.quran-ayahs {
  border-top: 1px solid rgb(var(--strong));
}
.quran-round {
  @apply inline-flex h-11 w-11 items-center justify-center rounded-full border border-field bg-card text-heading disabled:opacity-40;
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
            { '@type': 'ListItem', position: 1, name: 'Athar Al \'Ilm', item: `${SEO_ORIGIN}/` },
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
  infoLoading,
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
} = q
mushafPage.value = Number(route.query.page) || 1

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
  if (!reciterHasTiming(activeReciter.value)) {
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

// Used by the child components.
Object.assign(q, {
  setExperience,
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
