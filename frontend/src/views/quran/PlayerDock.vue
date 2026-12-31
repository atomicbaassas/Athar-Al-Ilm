<template>
  <div
    v-if="modes.player"
    class="quran-dock sticky bottom-0 z-40 bg-band pb-[max(12px,env(safe-area-inset-bottom))] pt-3 text-white"
    :class="experience === 'practice' && practicePhase === 'recording' && practiceSpeaking ? 'practice-panel--live' : ''"
    role="region"
    :aria-label="experience === 'practice' ? t('quran.experience.practice') : t('quran.listen')"
  >
    <div
      class="absolute inset-x-0 top-0 h-1 overflow-hidden"
      role="progressbar"
      :aria-valuenow="Math.round(experience === 'practice' && practicePhase === 'recording' ? practiceLevel * 100 : progressPct)"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-label="experience === 'practice' && practicePhase === 'recording' ? t('quran.practice.level') : t('quran.nowPlaying')"
    >
      <div
        class="h-full w-full origin-left transition-transform ease-out rtl:origin-right"
        :class="experience === 'practice' && practicePhase === 'recording' ? 'bg-coral duration-75' : 'bg-highlight duration-150'"
        :style="{ transform: `scaleX(${(experience === 'practice' && practicePhase === 'recording'
          ? Math.max(0.04, practiceLevel)
          : progressPct / 100)})` }"
      />
    </div>

    <div class="dock-row mx-auto max-w-[1440px]">
      <div v-if="experience === 'practice'" class="mb-2 space-y-0.5 text-[15px] leading-snug text-on-band">
        <p>{{ t('quran.practice.advisory') }}</p>
        <p v-if="practiceServerAdvisory" dir="ltr" lang="en">{{ practiceServerAdvisory }}</p>
      </div>

      <div class="flex min-w-0 items-center gap-2 sm:gap-[18px]">
        <button
          type="button"
          class="quran-play-btn inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full disabled:opacity-40"
          :class="dockPrimaryIsMic && practicePhase === 'recording'
            ? ['practice-mic bg-coral text-white', practiceSpeaking ? 'practice-mic--hot' : '']
            : 'bg-highlight text-on-highlight'"
          :aria-label="dockPrimaryLabel"
          :disabled="!dockPrimaryEnabled"
          @click="onDockPrimary"
        >
          <i v-if="dockPrimaryIsMic" class="pi pi-microphone text-lg" aria-hidden="true" />
          <svg v-else class="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path v-if="isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            <path v-else d="M8 5v14l11-7L8 5z" />
          </svg>
        </button>

        <div
          class="min-w-0 flex-1 leading-[1.4]"
          :role="experience === 'practice' ? 'status' : undefined"
          :aria-live="experience === 'practice' && practicePhase === 'recording' ? 'assertive' : 'polite'"
        >
          <p class="truncate font-medium">{{ stickyTitle }}</p>
          <p
            class="truncate text-[15px]"
            :class="practiceError && experience === 'practice' ? 'text-highlight' : 'text-on-band'"
          >
            {{ dockSubtitle }}
          </p>
        </div>

        <div class="flex shrink-0 items-center">
          <button
            type="button"
            class="dock-btn max-sm:!hidden"
            :aria-label="t('quran.prevAyah')"
            :disabled="!playingVerse || playingVerse <= 1 || practiceBlocksNav"
            @click="stepAyah(-1)"
          >
            <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="dock-btn max-sm:!hidden"
            :aria-label="t('quran.nextAyah')"
            :disabled="!playingVerse || playingVerse >= ayahs.length || !canAdvancePractice"
            @click="stepAyah(1)"
          >
            <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="dock-btn"
            :class="dockToolsOpen ? 'bg-white/15' : ''"
            :aria-expanded="dockToolsOpen ? 'true' : 'false'"
            :aria-label="t('quran.optionsMore')"
            @click="dockToolsOpen = !dockToolsOpen"
          >
            <i class="pi pi-ellipsis-h" aria-hidden="true" />
          </button>
        </div>

        <button type="button" class="dock-pill min-w-[52px] shrink-0 tabular-nums" dir="ltr" :aria-label="`${t('quran.speedLabel')} ${playbackSpeed}×`" @click="cycleSpeed">
          {{ playbackSpeed }}×
        </button>
      </div>

      <div v-if="dockToolsOpen" class="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="dock-btn sm:!hidden"
          :aria-label="t('quran.prevAyah')"
          :disabled="!playingVerse || playingVerse <= 1 || practiceBlocksNav"
          @click="stepAyah(-1)"
        >
          <i class="pi pi-chevron-left text-sm rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="dock-btn sm:!hidden"
          :aria-label="t('quran.nextAyah')"
          :disabled="!playingVerse || playingVerse >= ayahs.length || !canAdvancePractice"
          @click="stepAyah(1)"
        >
          <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="dock-pill px-4"
          :class="abLoop.start ? '!border-highlight !bg-highlight !text-on-highlight' : ''"
          :aria-label="abLabel"
          @click="setAbMarker"
        >
          {{ abLabel }}
        </button>
        <button type="button" class="dock-pill px-4" :aria-label="sleepLabel" @click="cycleSleep">
          {{ sleepLabel }}
        </button>
      </div>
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
.dock-row {
  padding-inline: clamp(20px, 7vw, 100px);
}
.dock-btn {
  @apply inline-flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-35;
}
.dock-pill {
  @apply inline-flex min-h-11 items-center justify-center rounded-full;
  border: 1px solid #4E6680;
}
.quran-dock :focus-visible {
  outline-color: rgb(var(--highlight));
}

.practice-mic--hot {
  animation: practice-mic-pulse 0.9s ease-in-out infinite;
}

.practice-panel--live {
  outline: 2px solid rgb(var(--highlight));
  outline-offset: -2px;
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
