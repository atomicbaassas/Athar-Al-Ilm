<template>
  <div
    v-if="modes.player"
    class="quran-dock fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-card/95 backdrop-blur-md
           px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] transition-colors"
    :class="experience === 'practice' ? practicePanelClass : ''"
    role="region"
    :aria-label="experience === 'practice' ? t('quran.experience.practice') : t('quran.listen')"
  >
    <div
      class="max-w-6xl mx-auto h-1 rounded-full bg-panel overflow-hidden mb-2"
      role="progressbar"
      :aria-valuenow="Math.round(experience === 'practice' && practicePhase === 'recording' ? practiceLevel * 100 : progressPct)"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="experience === 'practice' && practicePhase === 'recording' ? t('quran.practice.level') : t('quran.nowPlaying')"
    >
      <div
        class="h-full w-full origin-left rtl:origin-right transition-transform ease-out"
        :class="experience === 'practice' && practicePhase === 'recording' ? 'bg-coral duration-75' : 'bg-navy duration-150'"
        :style="{ transform: `scaleX(${(experience === 'practice' && practicePhase === 'recording'
          ? Math.max(0.04, practiceLevel)
          : progressPct / 100)})` }"
      />
    </div>

    <div v-if="experience === 'practice'" class="max-w-6xl mx-auto mb-1.5 text-xs leading-snug text-body space-y-0.5">
      <p>{{ t('quran.practice.advisory') }}</p>
      <p v-if="practiceServerAdvisory" dir="ltr" lang="en" class="text-body">{{ practiceServerAdvisory }}</p>
    </div>

    <div class="max-w-6xl mx-auto flex items-center gap-1.5 sm:gap-2 min-w-0">
      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 min-w-11 w-11 h-11 rounded-full text-body
               touch-manipulation disabled:opacity-35 shrink-0 hover:bg-panel"
        :aria-label="t('quran.prevAyah')"
        :disabled="!playingVerse || playingVerse <= 1 || practiceBlocksNav"
        @click="stepAyah(-1)"
      >
        <svg class="w-4 h-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <button
        type="button"
        class="quran-play-btn inline-flex items-center justify-center w-12 h-12 rounded-full
               touch-manipulation shrink-0 disabled:opacity-40"
        :class="dockPrimaryIsMic
          ? (practicePhase === 'recording'
            ? (practiceSpeaking ? 'practice-mic practice-mic--hot bg-coral text-white' : 'practice-mic bg-coral text-white')
            : 'bg-navy text-on-navy')
          : 'bg-navy text-on-navy'"
        :aria-label="dockPrimaryLabel"
        :disabled="!dockPrimaryEnabled"
        @click="onDockPrimary"
      >
        <svg v-if="dockPrimaryIsMic" class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2z" />
        </svg>
        <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path v-if="isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
          <path v-else d="M8 5v14l11-7L8 5z" />
        </svg>
      </button>

      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 min-w-11 w-11 h-11 rounded-full text-body
               touch-manipulation disabled:opacity-35 shrink-0 hover:bg-panel"
        :aria-label="t('quran.nextAyah')"
        :disabled="!playingVerse || playingVerse >= ayahs.length || !canAdvancePractice"
        @click="stepAyah(1)"
      >
        <svg class="w-4 h-4 rtl:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <path d="M9 18l6-6-6-6" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </button>

      <div
        class="min-w-0 flex-1 ps-1"
        :role="experience === 'practice' ? 'status' : undefined"
        :aria-live="experience === 'practice' && practicePhase === 'recording' ? 'assertive' : 'polite'"
      >
        <p class="text-sm font-medium text-heading truncate">
          {{ stickyTitle }}
        </p>
        <p
          class="text-xs truncate"
          :class="practiceError && experience === 'practice' ? 'text-danger' : 'text-body'"
        >
          {{ dockSubtitle }}
        </p>
      </div>

      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 min-w-11 px-2 rounded-lg
               text-sm font-medium tabular-nums text-body touch-manipulation shrink-0
               hover:bg-panel"
        :aria-label="t('quran.speedLabel')"
        @click="cycleSpeed"
      >
        {{ playbackSpeed === 1 ? '1×' : `${playbackSpeed}×` }}
      </button>

      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 min-w-11 rounded-lg text-body
               touch-manipulation shrink-0 hover:bg-panel"
        :class="dockToolsOpen ? 'bg-panel text-heading' : ''"
        :aria-expanded="dockToolsOpen ? 'true' : 'false'"
        :aria-label="t('quran.optionsMore')"
        @click="dockToolsOpen = !dockToolsOpen"
      >
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="6" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="18" cy="12" r="1.6" />
        </svg>
      </button>
    </div>

    <div
      v-if="dockToolsOpen"
      class="max-w-6xl mx-auto mt-1.5 flex flex-wrap items-center gap-2 pb-0.5"
    >
      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 px-3 rounded-lg text-xs font-semibold touch-manipulation"
        :class="abLoop.start ? 'bg-highlight text-on-highlight' : 'bg-panel text-body'"
        :aria-label="abLabel"
        @click="setAbMarker"
      >
        {{ abLabel }}
      </button>
      <button
        type="button"
        class="inline-flex items-center justify-center min-h-11 px-3 rounded-lg bg-panel
               text-xs font-semibold text-body touch-manipulation"
        :aria-label="sleepLabel"
        @click="cycleSleep"
      >
        {{ sleepLabel }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { inject } from 'vue'

const {
  t,
  modes,
  experience,
  playingVerse,
  isPlaying,
  ayahs,
  practicePhase,
  practiceError,
  practiceLevel,
  practiceSpeaking,
  practiceServerAdvisory,
  practiceBlocksNav,
  canAdvancePractice,
  practicePanelClass,
  playbackSpeed,
  progressPct,
  dockToolsOpen,
  abLoop,
  dockPrimaryIsMic,
  dockPrimaryLabel,
  dockPrimaryEnabled,
  stickyTitle,
  dockSubtitle,
  abLabel,
  sleepLabel,
  cycleSpeed,
  onDockPrimary,
  stepAyah,
  setAbMarker,
  cycleSleep,
} = inject('quranReader')
</script>

<style scoped>
.quran-page--listen .quran-dock {
  box-shadow: 0 -12px 40px -24px rgba(11, 61, 46, 0.35);
}

.practice-mic--hot {
  animation: practice-mic-pulse 0.9s ease-in-out infinite;
}

.practice-panel--live {
  outline: 1px solid rgba(220, 38, 38, 0.2);
}

@keyframes practice-mic-pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.04); }
}

@media (prefers-reduced-motion: reduce) {
  .practice-mic--hot {
    animation: none;
  }
}
</style>
