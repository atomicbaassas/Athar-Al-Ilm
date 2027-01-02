<template>
  <!-- Pattern: Split Pane -->
  <div
    class="quran-page overflow-x-clip"
    :class="[playerRoom, { [BESIDE_SETTINGS]: optionsOpen && playerState !== 'open' }]"
  >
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

      <div class="mt-2.5 flex flex-wrap items-start gap-x-12 gap-y-6 lg:mt-5 lg:flex-nowrap">
        <SurahList />

        <section class="min-h-[45vh] min-w-0 flex-[2.6_1_320px]">
          <div class="flex min-h-11 items-center gap-2">
            <div id="quran-surah-slot" class="flex min-w-0 flex-1 items-center lg:hidden" />
            <div class="flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden max-lg:hidden">
              <h2 class="shrink-0 text-xl font-medium leading-tight text-heading">
                <bdi>{{ surahTitle(activeSurah, locale) }}</bdi>
              </h2>
              <p v-if="activeSurah" class="shrink-0 text-xs text-body">
                {{ verseCount(activeSurah) }} {{ t('quran.ayahs') }}
              </p>
            </div>
            <button
              v-if="experience === 'read'"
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
          <AtharLoader v-if="!selectedChapter && infoLoading" class="min-h-[300px]" :label="t('quran.loadingSurahs')" />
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
              <MushafPage
                v-else-if="readView === 'mushaf'"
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
        </section>
      </div>
    </PageShell>

    <QuranPlayer v-if="experience === 'read'" @settings="optionsOpen = true" />
    <PlayerDock v-else />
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
.quran-shell { padding-top: 0.75rem; padding-bottom: calc(4rem + var(--player-room, 0px)); }
/* Room for what is fixed to the bottom, above the phone bar. */
.quran-page--bar { --player-room: 132px; }
.quran-page--line { --player-room: 54px; }
.quran-page--docked { --player-room: calc(3.5rem + env(safe-area-inset-bottom)); }
@media (min-width: 1024px) {
  .quran-page--bar { --player-room: 77px; }
}
.quran-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-panel;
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
  dockToolsOpen,
} = q
if (route.query.page) mushafPage.value = Number(route.query.page) || 1

// Room for the settings panel; below 1280px the surah list gives way to the ayat as well.
const BESIDE_SETTINGS = 'lg:pe-[340px] lg:max-xl:[&_#quran-surah-drawer-panel]:hidden'

const listRef = ref(null)
useVisibleTafsir(listRef, q)

const playerRoom = computed(() => {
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
  document.documentElement.style.removeProperty('--sheet-top')
  document.documentElement.style.removeProperty('--sheet-bottom')
})
</script>
