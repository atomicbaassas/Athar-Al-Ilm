<!-- Large in-page player hub for Listening and Learning: playback, reciter, speed and display loops inside one surface. -->
<template>
  <section
    class="large-player text-white"
    :class="collapsed
      ? 'fixed bottom-3 inset-x-3 z-40 mx-auto max-w-2xl rounded-2xl bg-band shadow-xl sm:bottom-5 sm:left-auto sm:right-6 sm:w-[640px]'
      : 'rounded-2xl bg-band p-4 shadow-md sm:p-5'"
    role="region"
    :aria-label="t('quran.listen')"
  >
    <!-- Collapsed mode: compact floating transport with expand button, never steals reading space. -->
    <div v-if="collapsed" class="flex items-center gap-1.5">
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

    <!-- Full large player: everything lives inside one coherent control centre. -->
    <template v-else>
      <div class="flex items-center justify-between gap-3">
        <p class="text-xs font-medium text-on-band">{{ modeEyebrow }}</p>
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

      <!-- Live recitation / ayah progress (read-only ring styled bar, never a stuck fake slider). -->
      <div
        class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15"
        role="progressbar"
        :aria-valuenow="Math.round(clampedProgress)"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-label="t('quran.nowPlaying')"
      >
        <div class="h-full rounded-full bg-highlight transition-[width] duration-150" :style="{ width: `${clampedProgress}%` }" />
      </div>

      <div class="mt-3">
        <p dir="auto" class="truncate text-xl font-medium text-white"><bdi>{{ stickyTitle }}</bdi></p>
        <p class="mt-0.5 truncate text-sm text-on-band">{{ dockSubtitle }}</p>
      </div>

      <!-- Main paid transport -->
      <div class="mt-3 flex items-center justify-between gap-2 sm:justify-center sm:gap-8">
        <button
          type="button"
          class="transport-side-btn"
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
            @click="onPlayPause"
          >
            <svg class="h-8 w-8 text-xl" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path v-if="isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
              <path v-else d="M8 5v14l11-7L8 5z" />
            </svg>
          </button>
          <span class="mt-1 text-xs font-medium text-on-band">{{ isPlaying ? t('quran.pause') : t('quran.playSurah') }}</span>
        </div>

        <button
          type="button"
          class="transport-side-btn"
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

      <!-- Reciter choice lives right inside the audio player, no separate reciter above. -->
      <label class="mt-3 block text-xs font-medium text-on-band">
        <span>{{ t('quran.reciterLabel') }}</span>
        <select
          id="quran-reciter"
          class="large-select mt-1 block"
          :value="reciterId"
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

      <!-- Toggles and actions all inside the large player. Label/border accent; no loud icon container fills. -->
      <div class="mt-3 flex flex-wrap items-center gap-2 border-t border-white/15 pt-3">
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
          <i class="pi pi-align-justify text-xs" aria-hidden="true" />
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
      </div>
    </template>
  </section>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import { QURAN_RECITERS, reciterHasTiming, saveModes } from '@/api/quran'

const bag = inject('quranReader')
const {
  t,
  locale,
  modes,
  experience,
  playingVerse,
  isPlaying,
  ayahs,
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
} = bag

const collapsed = ref(false)


const reciterOptions = computed(() => QURAN_RECITERS)
const modeEyebrow = computed(() => {
  if (isPlaying.value) return t('quran.nowPlaying')
  return experience.value === 'learn' ? t('quran.experience.learn') : t('quran.experience.listen')
})
const playerPrimaryLabel = computed(() => (isPlaying.value ? t('quran.pause') : t('quran.playSurah')))
const currentSleepLabel = computed(() => sleepLabel.value ?? t('quran.sleepOff'))
const clampedProgress = computed(() => Math.min(100, Math.max(0, Number(progressPct?.value || 0))))

const prevDisabled = computed(() => (
  modes.player && playingVerse.value !== null && playingVerse.value <= 1 && experience.value !== 'practice'
))
const nextDisabled = computed(() => (
  modes.player && playingVerse.value !== null && playingVerse.value >= (ayahs.value?.length || 0) && experience.value !== 'practice'
))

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

function onAbLoop() {
  ensureAudioMode()
  // Standard setAbMarker sets A then B, then creates A-B loop. Tapping an active loop starts it cleanly.
  setAbMarker()
}

function onReciterChange(event) {
  reciterId.value = event.target.value
}

function toggleFeature(key) {
  if (typeof bag.toggleMode === 'function') {
    bag.toggleMode(key)
  } else {
    modes[key] = !modes[key]
    saveModes(modes)
  }
}
</script>

<style scoped>
.mini-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight;
}
.transport-side-btn {
  @apply inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-white hover:text-highlight disabled:opacity-35;
}
.speed-pill {
  @apply inline-flex h-11 min-w-12 shrink-0 items-center justify-center rounded-full border border-white/30 text-sm font-medium tabular-nums text-white hover:text-highlight;
}
.large-select {
  @apply w-full rounded-lg border bg-card text-heading;
  min-height: 44px;
  height: 44px;
  border: 1px solid rgb(var(--quiet));
  font-size: 1rem;
}
.player-toggle {
  @apply inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-white/25 px-3 text-sm font-medium text-white touch-manipulation;
}
.player-toggle--on {
  border-color: rgb(var(--highlight));
  color: rgb(var(--highlight));
}
.large-player :focus-visible {
  outline-color: rgb(var(--highlight));
}
</style>
