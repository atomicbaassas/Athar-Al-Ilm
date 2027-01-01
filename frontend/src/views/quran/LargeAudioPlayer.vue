<!-- Large in-page player hub for Listening and Learning. Inspired by Video.js viewport+deck and APlayer lyric sync. -->
<template>
  <section
    class="large-player overflow-hidden text-white"
    :class="collapsed
      ? 'fixed bottom-3 inset-x-3 z-40 mx-auto max-w-2xl rounded-2xl bg-band shadow-xl sm:bottom-5 sm:left-auto sm:right-6 sm:w-[640px]'
      : 'rounded-[20px] bg-band shadow-lg ring-1 ring-divider'"
    role="region"
    :aria-label="t('quran.listen')"
  >
    <!-- Collapsed optional mini bar (only by user choice). -->
    <div v-if="collapsed" class="flex items-center gap-1.5 p-2">
      <button
        type="button"
        class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight"
        :aria-label="playerPrimaryLabel"
        @click="onPlayPause"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path v-if="isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
          <path v-else d="M8 5v14l11-7L8 5z" />
        </svg>
      </button>
      <div class="min-w-0 flex-1 px-1.5 text-white">
        <p class="truncate text-sm font-medium">{{ stickyTitle }}</p>
        <p class="truncate text-xs text-on-band">{{ dockSubtitle }}</p>
      </div>
      <button type="button" class="mini-icon-btn" :aria-label="t('quran.prevAyah')" @click="onStep(-1)">
        <i class="pi pi-chevron-left text-xs rtl:rotate-180" aria-hidden="true" />
      </button>
      <button type="button" class="mini-icon-btn" :aria-label="t('quran.nextAyah')" @click="onStep(1)">
        <i class="pi pi-chevron-right text-xs rtl:rotate-180" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="mini-icon-btn"
        :aria-label="t('quran.expandPlayer')"
        :title="t('quran.expandPlayer')"
        @click="collapsed = false"
      >
        <i class="pi pi-chevron-up text-sm" aria-hidden="true" />
      </button>
    </div>

    <template v-else>
      <!-- Top eyebrow + transport-friendly collapse tucked cleanly into one slim bar -->
      <div class="flex items-center justify-between gap-2 px-4 pt-3 text-xs font-medium text-on-band">
        <span>{{ modeEyebrow }}</span>
        <button
          type="button"
          class="mini-icon-btn -my-2"
          :aria-label="t('quran.collapsePlayer')"
          :title="t('quran.collapsePlayer')"
          @click="collapsed = true"
        >
          <i class="pi pi-chevron-down text-sm" aria-hidden="true" />
        </button>
      </div>

      <div class="mx-4 h-1 overflow-hidden rounded-full bg-white/15" role="progressbar" :aria-valuenow="Math.round(clampedProgress)" aria-valuemin="0" aria-valuemax="100" :aria-label="t('quran.nowPlaying')">
        <div class="h-full rounded-full bg-highlight transition-[width] duration-150" :style="{ width: `${clampedProgress}%` }" />
      </div>

      <!-- Media / lyric viewport INSIDE the player: Quran verses, translation and tafsir live here. -->
      <div class="px-4 pt-2">
        <div class="player-pane bg-card text-body">
          <!-- Inside-player reader toolbar (view filter + size + share current). -->
          <div class="pane-toolbar flex items-center justify-between gap-2 border-b border-divider bg-panel px-2 py-1.5">
            <div class="flex items-center rounded-xl bg-card p-0.5" role="group" :aria-label="t('quran.readView.label')">
              <button
                type="button"
                class="mini-seg-btn rounded-lg px-2.5 text-xs font-medium text-body"
                :class="viewScope === 'single' ? 'bg-panel font-semibold text-heading' : ''"
                :aria-pressed="viewScope === 'single'"
                @click="viewScope = 'single'"
              >{{ t('quran.viewCurrentAyah') }}</button>
              <button
                type="button"
                class="mini-seg-btn rounded-lg px-2.5 text-xs font-medium text-body"
                :class="viewScope === 'all' ? 'bg-panel font-semibold text-heading' : ''"
                :aria-pressed="viewScope === 'all'"
                @click="viewScope = 'all'"
              >{{ t('quran.viewAllAyat') }}</button>
            </div>

            <div class="flex items-center gap-0.5" dir="ltr">
              <button
                type="button"
                class="pane-icon-btn"
                :disabled="sizeIndex <= 0"
                :aria-label="t('quran.smallerText')"
                :title="t('quran.arabicSize')"
                @click="sizeDelta(-1)"
              >A−</button>
              <button
                type="button"
                class="pane-icon-btn"
                :disabled="sizeIndex >= 2"
                :aria-label="t('quran.largerText')"
                :title="t('quran.arabicSize')"
                @click="sizeDelta(1)"
              >A+</button>
              <button
                type="button"
                class="pane-icon-btn"
                :aria-label="t('quran.share')"
                :title="t('quran.share')"
                @click="onShareCurrent"
              >
                <i class="pi pi-share-alt text-sm text-body" aria-hidden="true" />
              </button>
            </div>
          </div>

          <ol
            ref="paneRef"
            class="player-verses relative max-h-[21rem] min-h-[10rem] overflow-y-auto overscroll-contain px-3 py-2"
            :aria-busy="ayahLoading ? 'true' : 'false'"
          >
            <li
              v-for="a in displayedVerses"
              :key="a.verse"
              :id="`ayah-${a.verse}`"
              :data-player-verse="a.verse"
              class="player-verse py-2.5"
              :class="currentClass(a.verse)"
            >
              <div class="flex items-start gap-2">
                <!-- Whole verse click plays from it (lyric-panel tap-to-sync model). -->
                <button
                  type="button"
                  class="player-verse-btn min-w-0 flex-1 rounded-xl px-2 py-1.5 text-start"
                  :class="playingVerse === a.verse ? 'text-heading' : 'text-heading'"
                  :aria-label="`${t('quran.playAyah')} ${selectedChapter}:${a.verse}`"
                  @click="playVerseRow(a.verse)"
                >
                  <span class="mb-1.5 flex items-center justify-between gap-2 text-xs font-medium tabular-nums text-faint" dir="ltr">
                    <span>{{ selectedChapter }}:{{ a.verse }}</span>
                    <span v-if="playingVerse === a.verse" class="text-highlight-player">
                      <i class="pi text-xs" :class="isPlaying ? 'pi-volume-up' : 'pi-pause'" aria-hidden="true" />
                    </span>
                  </span>

                  <span
                    dir="rtl"
                    lang="ar"
                    class="block break-words font-arabic text-heading"
                    :class="paneArClass"
                    style="text-align: right"
                  >
                    <template v-if="modes.wordSync && modes.player && playingVerse === a.verse && a.words?.length">
                      <span
                        v-for="(w, wi) in a.words"
                        :key="`${a.verse}-${wi}`"
                        class="quran-word inline rounded px-0.5 transition-colors"
                        :class="wordClass(a.verse, wi + 1)"
                      >{{ w }}{{ wi < a.words.length - 1 ? ' ' : '' }}</span>
                    </template>
                    <template v-else>{{ a.arabic }}</template>
                  </span>

                  <span
                    v-if="showTranslation && a.translation"
                    class="mt-2 block text-base leading-[1.65] text-body"
                    :dir="translationLang === 'ar' ? 'rtl' : 'ltr'"
                    :lang="translationLang"
                  >{{ a.translation }}</span>
                </button>

                <!-- Tafsir button only while Tafsir layer is ON (or opened via per-row chip above). -->
                <button
                  v-if="modes.tafsir"
                  type="button"
                  class="pan-tafsir-btn inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-xs font-semibold"
                  :class="openTafsirVerse === a.verse ? 'bg-panel text-heading' : 'text-body hover:bg-panel hover:text-heading'"
                  :aria-expanded="openTafsirVerse === a.verse ? 'true' : 'false'"
                  :aria-label="`${t('quran.tafsir.label')} ${selectedChapter}:${a.verse}`"
                  @click="toggleRowTafsir(a.verse)"
                >
                  <i class="pi" :class="openTafsirVerse === a.verse ? 'pi-chevron-up' : 'pi-chevron-down'" aria-hidden="true" />
                </button>
              </div>

              <!-- Tafsir lives INSIDE this player pane. -->
              <div v-if="showTafsirHere(a.verse)" class="tafsir-inside mt-2 rounded-xl border-s-2 p-3">
                <p class="mb-1.5 text-xs font-semibold text-heading">{{ t('quran.tafsir.label') }} · {{ tafsirName }}</p>
                <AtharLoader v-if="isTafsirLoading(a.verse)" class="!py-3" :label="t('quran.tafsir.loading')" />
                <p v-else-if="tafsirContent(a.verse)" class="tafsir-arabic font-arabic" dir="rtl" lang="ar">{{ tafsirContent(a.verse) }}</p>
                <p v-else class="text-sm text-body">{{ t('quran.tafsir.error') }}</p>
              </div>
            </li>
          </ol>
        </div>
      </div>

      <!-- Deck below the viewport: classic Play / Prev / Next inside the same player. -->
      <div class="px-4 pb-4 pt-3 sm:p-5 sm:pt-3">
        <div class="flex items-center justify-between gap-2 sm:justify-center sm:gap-8">
          <button
            type="button"
            class="transport-btn"
            :disabled="prevDisabled"
            :aria-label="t('quran.prevAyah')"
            :title="t('quran.prevAyah')"
            @click="onStep(-1)"
          >
            <i class="pi pi-chevron-left rtl:rotate-180" aria-hidden="true" />
          </button>

          <div class="flex shrink-0 flex-col items-center">
            <button
              type="button"
              class="inline-flex h-20 w-20 items-center justify-center rounded-full bg-highlight text-on-highlight shadow-lg transition-transform active:scale-[0.98]"
              :aria-label="playerPrimaryLabel"
              :title="playerPrimaryLabel"
              @click="onPlayPause"
            >
              <svg class="h-8 w-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path v-if="isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                <path v-else d="M8 5v14l11-7L8 5z" />
              </svg>
            </button>
            <span class="mt-1 text-xs font-medium text-on-band">{{ isPlaying ? t('quran.pause') : t('quran.playSurah') }}</span>
          </div>

          <button
            type="button"
            class="transport-btn"
            :disabled="nextDisabled"
            :aria-label="t('quran.nextAyah')"
            :title="t('quran.nextAyah')"
            @click="onStep(1)"
          >
            <i class="pi pi-chevron-right rtl:rotate-180" aria-hidden="true" />
          </button>

          <button
            type="button"
            class="speed-pill"
            :aria-label="`${t('quran.speedLabel')} ${playbackSpeed}×`"
            :title="t('quran.speedLabel')"
            @click="cycleSpeed"
          >
            {{ playbackSpeed }}×
          </button>
        </div>

        <!-- Reciter + toggles/actions all inside the large player -->
        <label class="mt-3 block text-xs font-medium text-on-band">
          <span class="sr-only">{{ t('quran.reciterLabel') }}</span>
          <select
            id="quran-reciter"
            class="large-select mt-1 block"
            :value="reciterId"
            :aria-label="t('quran.reciterLabel')"
            @change="onReciterChange"
          >
            <option
              v-for="r in reciterOptions"
              :key="r.id"
              :value="r.id"
              :disabled="modes.wordSync && !reciterHasTiming(r)"
            >{{ locale === 'ar' ? r.labelAr : r.label }}</option>
          </select>
        </label>

        <div class="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            class="player-toggle"
            :class="modes.tafsir ? 'player-toggle--on' : ''"
            :aria-pressed="modes.tafsir ? 'true' : 'false'"
            @click="toggleFeature('tafsir')"
          >
            <i class="pi pi-book text-xs" aria-hidden="true" />
            {{ t('quran.tafsir.label') }}
          </button>

          <button
            type="button"
            class="player-toggle"
            :class="modes.wordSync ? 'player-toggle--on' : ''"
            :aria-pressed="modes.wordSync ? 'true' : 'false'"
            :title="modes.wordSync ? t('quran.modes.wordSyncHint') : undefined"
            @click="toggleFeature('wordSync')"
          >
            <i class="pi" :class="modes.wordSync ? 'pi-align-center' : 'pi-align-justify'" aria-hidden="true" />
            {{ t('quran.modes.wordSync') }}
          </button>

          <button
            type="button"
            class="player-toggle"
            :class="abLoop.start && abLoop.end ? 'player-toggle--on' : ''"
            :aria-label="abLabel"
            :aria-pressed="(abLoop.start && abLoop.end) ? 'true' : 'false'"
            @click="onAbLoop"
          >
            <i class="pi pi-replay text-xs" aria-hidden="true" />
            <span>{{ abLabel }}</span>
          </button>

          <button
            type="button"
            class="player-toggle"
            :class="currentSleepLabel !== t('quran.sleepOff') ? 'player-toggle--on' : ''"
            :aria-label="currentSleepLabel"
            @click="cycleSleep"
          >
            <i class="pi pi-clock text-xs" aria-hidden="true" />
            {{ currentSleepLabel }}
          </button>

          <p v-if="audioError" class="col-span-2 text-xs font-medium text-highlight" role="alert">{{ audioError }}</p>
        </div>
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { QURAN_RECITERS, reciterHasTiming, saveModes } from '@/api/quran'

const bag = inject('quranReader')
const {
  t,
  locale,
  modes,
  experience,
  translationLang,
  showTranslation,
  playingVerse,
  isPlaying,
  ayahs,
  selectedChapter,
  ayahLoading,
  audioError,
  reciterId,
  progressPct,
  playbackSpeed,
  abLoop,
  stickyTitle,
  dockSubtitle,
  abLabel,
  sleepLabel,
  cycleSpeed,
  cycleSleep,
  setAbMarker,
  toggleStickyPlay,
  stepAyah,
  playVerse,
  copyShare,
  tafsirText,
  tafsirIsLoading,
  tafsirName,
  loadTafsir,
  wordClass,
} = bag

const quranArRef = bag.quranArSize
const collapsed = ref(false)
const viewScope = ref('all') // 'all' shows surah verses inside scrollable reader pane; 'single' focuses current ayah.
const openTafsirVerse = ref(null)
const paneRef = ref(null)

const reciterOptions = computed(() => QURAN_RECITERS)
const sizeIndex = computed(() => Number(quranArRef?.value ?? 1))
const paneArClass = computed(() => ['pane-ar--0', 'pane-ar--1', 'pane-ar--2'][sizeIndex.value] || 'pane-ar--1')
const modeEyebrow = computed(() => {
  if (isPlaying.value) return t('quran.nowPlaying')
  return experience.value === 'learn' ? t('quran.experience.learn') : t('quran.experience.listen')
})
const playerPrimaryLabel = computed(() => (isPlaying.value ? t('quran.pause') : t('quran.playSurah')))
const currentSleepLabel = computed(() => sleepLabel?.value ?? t('quran.sleepOff'))
const clampedProgress = computed(() => Math.min(100, Math.max(0, Number(progressPct?.value || 0))))

const focusVerseNumber = computed(() => {
  if (playingVerse.value != null) return playingVerse.value
  if (openTafsirVerse.value != null) return openTafsirVerse.value
  return ayahs.value[0]?.verse || 1
})
const displayedVerses = computed(() => {
  const list = ayahs.value || []
  if (viewScope.value !== 'single') return list
  return list.filter(a => a.verse === focusVerseNumber.value)
})

const prevDisabled = computed(() => (
  modes.player && playingVerse.value !== null && playingVerse.value <= 1 && experience.value !== 'practice'
))
const nextDisabled = computed(() => (
  modes.player && playingVerse.value !== null && playingVerse.value >= (ayahs.value?.length || 0) && experience.value !== 'practice'
))

function currentClass(verse) {
  if (playingVerse.value === verse) return 'player-verse--on'
  return ''
}
function showTafsirHere(verse) {
  return Boolean(modes.tafsir && openTafsirVerse.value === verse)
}
function isTafsirLoading(verse) {
  return typeof tafsirIsLoading === 'function' ? Boolean(tafsirIsLoading(verse)) : false
}
function tafsirContent(verse) {
  return typeof tafsirText === 'function' ? tafsirText(verse) : ''
}
function ensureAudioMode() {
  if (!modes.player) {
    modes.player = true
    saveModes(modes)
  }
}
function onPlayPause() {
  ensureAudioMode()
  toggleStickyPlay()
}
function onStep(delta) {
  ensureAudioMode()
  stepAyah(delta)
}
function playVerseRow(verse) {
  ensureAudioMode()
  playVerse(verse, { queue: experience.value !== 'practice' })
}
function onAbLoop() {
  ensureAudioMode()
  setAbMarker()
}
function onReciterChange(event) {
  reciterId.value = event.target.value
}
function sizeDelta(d) {
  bag.stepQuranSize?.(d)
}
function onShareCurrent() {
  const v = playingVerse.value || displayTargetVerse()
  if (v != null) copyShare?.(v)
}
function displayTargetVerse() {
  return ayahs.value[0]?.verse || null
}
function toggleFeature(key) {
  if (key === 'tafsir') {
    const turningOn = !modes.tafsir
    if (typeof bag.toggleMode === 'function') bag.toggleMode('tafsir')
    else { modes.tafsir = !modes.tafsir; saveModes(modes) }
    if (turningOn) {
      const v = focusVerseNumber.value
      openTafsirVerse.value = v
      loadTafsir?.(v)
      centerVerseInPane(v)
    } else {
      openTafsirVerse.value = null
    }
    return
  }
  if (typeof bag.toggleMode === 'function') {
    bag.toggleMode(key)
  } else {
    modes[key] = !modes[key]
    saveModes(modes)
  }
}

function toggleRowTafsir(verse) {
  if (openTafsirVerse.value === verse) {
    openTafsirVerse.value = null
    return
  }
  openTafsirVerse.value = verse
  loadTafsir?.(verse)
  centerVerseInPane(verse)
}

// Scroll ONLY the inner player verse pane (never jumps the outer page).
function centerVerseInPane(verse) {
  nextTick(() => {
    const pane = paneRef.value
    if (!pane) return
    const row = pane.querySelector(`[data-player-verse="${verse}"]`)
    if (!row) return
    const paneR = pane.getBoundingClientRect()
    const rowR = row.getBoundingClientRect()
    const reduce = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
    const top = pane.scrollTop + (rowR.top - paneR.top) - (pane.clientHeight - row.offsetHeight) / 2
    const clamped = Math.max(0, top)
    if (typeof pane.scrollTo === 'function') pane.scrollTo({ top: clamped, behavior: reduce ? 'auto' : 'smooth' })
    else pane.scrollTop = clamped
  })
}

watch(playingVerse, (v, prev) => {
  if (v != null && v !== prev) centerVerseInPane(v)
})
</script>

<style scoped>
.player-pane {
  overflow: hidden;
  border: 1px solid rgb(var(--divider));
  border-radius: 16px;
}
.pane-toolbar :deep(button) {
  font-size: 0.875rem;
}
.mini-seg-btn {
  min-height: 44px;
  white-space: nowrap;
}
.pane-icon-btn {
  @apply inline-flex h-11 w-11 items-center justify-center rounded-lg text-sm font-semibold text-body hover:text-heading disabled:opacity-35;
}
.player-verse {
  border-inline-start: 3px solid transparent;
  margin-inline: -2px;
  border-radius: 12px;
}
.player-verse--on {
  background-color: rgb(var(--highlight) / 0.14);
  border-inline-start-color: rgb(var(--highlight));
}
.player-verse-btn {
  min-height: 44px;
}
.player-verse-btn:hover {
  background-color: rgb(var(--panel) / 0.65);
}
.text-highlight-player {
  color: rgb(var(--focus));
}
.pane-ar--0 { font-size: clamp(24px, 6.2vw, 32px); line-height: 2.1; }
.pane-ar--1 { font-size: clamp(28px, 7.2vw, 36px); line-height: 2.15; }
.pane-ar--2 { font-size: clamp(33px, 8.6vw, 46px); line-height: 2.15; }

.tafsir-inside {
  background-color: rgb(var(--panel));
  border-color: rgb(var(--highlight));
  color: rgb(var(--heading));
}
.tafsir-arabic {
  font-size: 1.45rem;
  line-height: 2.1;
  color: rgb(var(--heading));
}

.transport-btn {
  @apply inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-white hover:text-highlight disabled:opacity-35;
}
.speed-pill {
  @apply inline-flex h-11 min-w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-sm font-medium tabular-nums text-white hover:text-highlight;
}
.mini-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight;
}
.large-select {
  @apply w-full rounded-xl text-heading;
  height: 44px;
  min-height: 44px;
  background-color: rgb(var(--card));
  border: 1px solid rgb(var(--quiet));
  padding-inline: 0.75rem 2rem;
  font-size: 1rem;
}
.player-toggle {
  @apply inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl border border-white/25 px-3 text-sm font-medium text-white touch-manipulation;
}
.player-toggle--on {
  border-color: rgb(var(--highlight));
  color: rgb(var(--highlight));
}

/* Fit the natural page survey without bars touching inner text. */
.large-player :focus-visible {
  outline-color: rgb(var(--focus));
}
</style>
