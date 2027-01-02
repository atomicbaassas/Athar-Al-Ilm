<!--
  The recitation controls, the same in the bar under the reader and in the full-screen player: where it
  is, previous, play, next, repeat and speed. A grid on phones, one row from 1024px. The `meta` slot is
  the reciter and what is recited; the default slot holds buttons of the place it is used in (`size` has
  its own corner).
-->
<template>
  <div class="bar" :class="{ 'bar--full': full }">
    <div class="meta flex min-w-0 flex-col items-start text-xs">
      <slot name="meta" />
    </div>

    <button type="button" class="player-btn previous h-12 w-12" :aria-label="t('quran.prevAyah')" :disabled="atStart" @click="bag.stepAyah(-1)">
      <svg class="rtl:rotate-180" width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.previous" /></svg>
    </button>
    <button type="button" class="play inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight" :aria-label="t(isPlaying ? 'quran.pause' : 'quran.playSurah')" @click="bag.toggleStickyPlay()">
      <svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
    </button>
    <button type="button" class="player-btn next h-12 w-12" :aria-label="t('quran.nextAyah')" :disabled="atEnd" @click="bag.stepAyah(1)">
      <svg class="rtl:rotate-180" width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.next" /></svg>
    </button>

    <div class="progress">
      <RecitationProgress class="[--bar:5px] lg:[--bar:6px]" />
    </div>

    <button
      type="button"
      data-repeat
      class="player-btn repeat h-11 w-11"
      :class="repeatMode === 'off' ? '' : 'border border-highlight bg-panel'"
      :aria-label="repeatLabel"
      :title="repeatLabel"
      @click="cycleRepeat"
    >
      <i class="pi pi-replay" aria-hidden="true" />
    </button>
    <button type="button" class="player-btn speed h-11 min-w-11 font-semibold tabular-nums" dir="ltr" :aria-label="`${t('quran.speedLabel')} ${speed}×`" @click="bag.cycleSpeed()">
      {{ speed }}×
    </button>
    <slot />
  </div>
</template>

<script setup>
import RecitationProgress from './RecitationProgress.vue'
import { ICONS, usePlayer } from './playerState'

// The full screen: one row on a phone on its side.
defineProps({ full: { type: Boolean, default: false } })

const { bag, t, isPlaying, speed, repeatMode, repeatLabel, cycleRepeat, atStart, atEnd } = usePlayer()
</script>

<style>
/* The player's round buttons, here and in the two players. In a layer, so `max-lg:hidden` still wins. */
@layer components {
  .player-btn {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    color: rgb(var(--heading));
  }
  /* A finger leaves no hover behind: the button would stay marked after the tap. */
  @media (hover: hover) { .player-btn:hover:not(:disabled) { background-color: rgb(var(--panel)); } }
  .player-btn:disabled { opacity: 0.35; }
}
</style>

<style scoped>
.bar {
  display: grid;
  grid-template-columns: repeat(5, auto);
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px 8px;
}
/* The long lines of text and the slider take the columns' width and never set it. */
.meta, .progress { contain: inline-size; }
.progress { grid-area: 1 / 1 / 2 / -1; }
/* Beside the size control, which is 44px wide. */
.meta { grid-area: 2 / 1 / 3 / -1; padding-inline: 6px 52px; line-height: 1.35; }
/* Above the slider's 44px target, which reaches into this row. */
.meta, :slotted(.size) { position: relative; z-index: 2; margin-block: 6px; }
:slotted(.size) { grid-area: 2 / 4 / 3 / 6; justify-self: end; }
.repeat { grid-area: 3 / 1; }
.previous { grid-area: 3 / 2; }
.play { grid-area: 3 / 3; }
.next { grid-area: 3 / 4; }
.speed { grid-area: 3 / 5; }

@media (max-height: 500px) and (min-width: 640px) and (max-width: 1023px) {
  .bar--full { display: flex; gap: 6px; padding: 6px 16px; }
  .bar--full .meta { contain: none; flex: 1 1 0; margin: 0; padding: 0; }
  .bar--full :slotted(.size) { margin: 0; }
  .bar--full .progress { flex: 1 1 0; margin-inline: 8px; }
}
@media (min-width: 1024px) {
  .bar { display: flex; gap: 6px; padding: 10px 32px; }
  .meta { contain: none; flex: 1 1 200px; margin: 0; margin-inline-end: 16px; padding: 0; }
  .progress { contain: none; flex: 2 1 0; min-width: 80px; margin-inline: 12px 24px; }
  .play { width: 56px; height: 56px; }
  :slotted(.size) { margin: 0; }
}
</style>
