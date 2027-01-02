<!-- Practise only: its microphone button lives here. Read uses QuranPlayer. -->
<template>
  <div
    class="quran-dock fixed inset-x-3 z-40 overflow-hidden rounded-card border border-divider bg-card text-heading shadow-xl sm:inset-x-6 md:mx-auto md:max-w-[840px]"
    :class="practicePhase === 'recording' && practiceSpeaking ? 'practice-panel--live' : ''"
    role="region"
    :aria-label="t('quran.experience.practice')"
  >
    <div
      class="h-1 w-full overflow-hidden bg-track"
      role="progressbar"
      :aria-valuenow="Math.round(practicePhase === 'recording' ? practiceLevel * 100 : progressPct)"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="practicePhase === 'recording' ? t('quran.practice.level') : t('quran.nowPlaying')"
    >
      <div
        class="h-full w-full origin-left transition-transform ease-out rtl:origin-right"
        :class="practicePhase === 'recording' ? 'bg-coral duration-75' : 'bg-highlight duration-150'"
        :style="{ transform: `scaleX(${(practicePhase === 'recording'
          ? Math.max(0.04, practiceLevel)
          : progressPct / 100)})` }"
      />
    </div>

    <!-- Extra tools open above the transport row so the play button never jumps. -->
    <div v-if="dockToolsOpen" class="flex flex-wrap items-center gap-2 border-b border-divider px-3.5 py-2.5 sm:px-4">
      <p class="w-full text-xs leading-snug text-body">{{ t('quran.practice.advisory') }}</p>
      <p v-if="practiceServerAdvisory" class="w-full truncate text-xs text-body" dir="ltr" lang="en">{{ practiceServerAdvisory }}</p>
      <button
        type="button"
        class="dock-pill dock-speed-mobile !px-3 tabular-nums"
        :aria-label="`${t('quran.speedLabel')} ${playbackSpeed}×`"
        @click="cycleSpeed"
      >
        {{ playbackSpeed }}×
      </button>
    </div>

    <div class="flex min-w-0 items-center gap-1.5 px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
      <button
        type="button"
        class="quran-play-btn inline-flex h-12 w-12 min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-40"
        :class="dockPrimaryIsMic && practicePhase === 'recording'
          ? ['practice-mic bg-coral text-white', practiceSpeaking ? 'practice-mic--hot' : '']
          : 'bg-highlight text-on-highlight'"
        :aria-label="dockPrimaryLabel"
        :disabled="!dockPrimaryEnabled"
        @click="onDockPrimary"
      >
        <i v-if="dockPrimaryIsMic" class="pi pi-microphone text-lg" aria-hidden="true" />
        <i v-else :class="isPlaying ? 'pi pi-pause text-lg' : 'pi pi-play text-lg'" aria-hidden="true" />
      </button>

      <div
        class="min-w-0 flex-1 px-1 leading-[1.38]"
        role="status"
        :aria-live="practicePhase === 'recording' ? 'assertive' : 'polite'"
      >
        <p class="dock-title truncate font-medium">{{ stickyTitle }}</p>
        <p
          class="dock-sub truncate"
          :class="practiceError ? 'text-danger' : 'text-body'"
        >
          {{ dockSubtitle }}
        </p>
      </div>

      <div class="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          class="dock-btn"
          :aria-label="t('quran.prevAyah')"
          :disabled="practiceBlocksNav"
          @click="stepAyah(-1)"
        >
          <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="dock-btn"
          :aria-label="t('quran.nextAyah')"
          :disabled="playingVerse === null || !canAdvancePractice"
          :title="!canAdvancePractice ? t('quran.practice.locked') : undefined"
          @click="stepAyah(1)"
        >
          <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="dock-btn"
          :class="dockToolsOpen ? 'bg-panel text-heading' : ''"
          :aria-expanded="dockToolsOpen ? 'true' : 'false'"
          :aria-label="t('quran.playbackTools')"
          :title="t('quran.playbackTools')"
          @click="dockToolsOpen = !dockToolsOpen"
        >
          <i class="pi pi-ellipsis-h" aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        class="dock-pill dock-speed min-w-11 shrink-0 tabular-nums"
        dir="ltr"
        :aria-label="`${t('quran.speedLabel')} ${playbackSpeed}×`"
        @click="cycleSpeed"
      >
        {{ playbackSpeed }}×
      </button>
    </div>
  </div>
</template>

<script setup>
import { inject } from 'vue'

const {
  t,
  playingVerse,
  isPlaying,
  practicePhase,
  practiceError,
  practiceLevel,
  practiceSpeaking,
  practiceServerAdvisory,
  practiceBlocksNav,
  canAdvancePractice,
  playbackSpeed,
  progressPct,
  dockToolsOpen,
  dockPrimaryIsMic,
  dockPrimaryLabel,
  dockPrimaryEnabled,
  stickyTitle,
  dockSubtitle,
  cycleSpeed,
  onDockPrimary,
  stepAyah,
} = inject('quranReader')
</script>
<style scoped>
@reference '../../assets/main.css';
.quran-dock { bottom: calc(var(--phone-bar, 0px) + 12px); }
.dock-btn {
  @apply inline-flex h-11 w-11 min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-panel disabled:opacity-35;
}
.dock-pill {
  @apply inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-field px-3 text-sm font-normal text-heading;
}
.dock-speed { display: none; }
.dock-speed-mobile { display: inline-flex; }
@media (min-width: 640px) {
  .dock-speed { display: inline-flex; }
  .dock-speed-mobile { display: none; }
}
.dock-title { font-size: 0.9375rem; }
.dock-sub { font-size: 0.875rem; }
@media (min-width: 640px) {
  .dock-title { font-size: 1.0625rem; }
  .dock-sub { font-size: 0.9375rem; }
}
.quran-dock :focus-visible {
  outline-color: rgb(var(--highlight));
}

.practice-mic--hot {
  animation: practice-mic-pulse 0.9s ease-in-out infinite;
}

.practice-panel--live {
  outline: 2px solid rgb(var(--highlight));
  outline-offset: -3px;
}

@keyframes practice-mic-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}

@media (prefers-reduced-motion: reduce) {
  .practice-mic--hot { animation: none; }
}
</style>
