<!--
  The recitation player: hidden (a thin line), normal (the bar) or open (QuranPlayerOpen).
  The page keeps the one <audio> and leaves room at its foot for the bar. Reader settings are the
  page's too: this only emits `settings`.
-->
<template>
  <div v-if="total" class="quran-player">
    <section
      class="fixed inset-x-0 bottom-[var(--phone-bar,0px)] z-40 border-t border-divider bg-card text-body"
      :aria-label="t('quran.player.label')"
    >
      <template v-if="shown === 'hidden'">
        <RecitationProgress line />
        <div class="flex h-[50px] items-center gap-2.5 pe-2 ps-3 lg:pe-8 lg:ps-6">
          <button type="button" class="round h-11 w-11" :aria-label="playLabel" @click="bag.toggleStickyPlay()">
            <svg width="19" height="19" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
          </button>
          <button type="button" class="flex min-h-11 min-w-0 flex-1 items-center rounded-control text-start text-sm text-heading" @click="setPlayerState('open')">
            <span class="truncate">{{ position }}</span>
            <span class="sr-only">. {{ t('quran.player.open') }}</span>
          </button>
          <button ref="showButton" type="button" class="round h-11 w-11" :aria-label="t('quran.player.show')" @click="show">
            <i class="pi pi-chevron-up" aria-hidden="true" />
          </button>
        </div>
      </template>

      <!-- One set of buttons: a grid on phones, one row from 1024px. -->
      <div v-else class="bar">
        <div class="meta flex min-w-0 flex-col text-xs lg:flex-col-reverse">
          <p v-if="audioError" class="text-danger" role="alert">{{ audioError }}</p>
          <p v-else class="truncate font-medium text-heading lg:text-sm lg:font-normal lg:text-body">{{ reciterName }}</p>
          <p class="truncate lg:text-base lg:font-semibold lg:text-heading">
            <span class="lg:hidden">{{ t('quran.player.ayahOf', { n: index + 1, total }) }}</span>
            <span class="max-lg:hidden">{{ position }}</span>
            <span v-if="repeatMode !== 'off'" class="font-normal text-body"> · {{ repeatLabel }}</span>
          </p>
        </div>

        <button type="button" class="round previous h-12 w-12" :aria-label="t('quran.prevAyah')" :disabled="atStart" @click="bag.stepAyah(-1)">
          <svg class="rtl:rotate-180" width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.previous" /></svg>
        </button>
        <button type="button" class="play inline-flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight" :aria-label="playLabel" @click="bag.toggleStickyPlay()">
          <svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
        </button>
        <button type="button" class="round next h-12 w-12" :aria-label="t('quran.nextAyah')" :disabled="atEnd" @click="bag.stepAyah(1)">
          <svg class="rtl:rotate-180" width="20" height="20" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.next" /></svg>
        </button>

        <div class="progress">
          <RecitationProgress class="[--bar:5px] lg:[--bar:6px]" />
        </div>

        <button
          type="button"
          data-repeat
          class="round repeat h-11 w-11"
          :class="repeatMode === 'off' ? '' : 'border border-highlight bg-panel'"
          :aria-label="repeatLabel"
          :title="repeatLabel"
          @click="cycleRepeat"
        >
          <i class="pi pi-replay" aria-hidden="true" />
        </button>
        <button type="button" class="round speed h-11 min-w-11 font-semibold tabular-nums" dir="ltr" :aria-label="`${t('quran.speedLabel')} ${speed}×`" @click="bag.cycleSpeed()">
          {{ speed }}×
        </button>
        <button type="button" class="round h-11 w-11 max-lg:hidden" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
          <i class="pi pi-share-alt" aria-hidden="true" />
        </button>
        <button type="button" class="round h-11 w-11 max-lg:hidden" :aria-label="t('quran.player.settings')" :title="t('quran.player.settings')" @click="emit('settings')">
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
        <button type="button" class="round open h-11 w-11" :aria-label="t('quran.player.open')" :title="t('quran.player.open')" @click="setPlayerState('open')">
          <i class="pi pi-arrow-up-right-and-arrow-down-left-from-center" aria-hidden="true" />
        </button>
        <button ref="hideButton" type="button" class="round hide h-11 w-11" :aria-label="t('quran.player.hide')" :title="t('quran.player.hide')" @click="hide">
          <i class="pi pi-chevron-down" aria-hidden="true" />
        </button>
      </div>
    </section>

    <QuranPlayerOpen v-if="playerState === 'open'" @settings="emit('settings')" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, unref } from 'vue'
import { getReciterById } from '@/api/quran'
import QuranPlayerOpen from './QuranPlayerOpen.vue'
import RecitationProgress from './RecitationProgress.vue'
import { closePlayer, ICONS, openedFrom, playerState, setPlayerState, usePlayer } from './playerState'

const emit = defineEmits(['settings'])

const {
  bag, t, locale, total, index, isPlaying, surahName, speed,
  repeatMode, repeatLabel, cycleRepeat, atStart, atEnd, share,
} = usePlayer()

// The bar stays under the open player, so the focus can go back to the button that opened it.
const shown = computed(() => (playerState.value === 'open' ? openedFrom.value : playerState.value))
const playLabel = computed(() => t(isPlaying.value ? 'quran.pause' : 'quran.playSurah'))
const position = computed(() => t('quran.player.surahAyah', { surah: surahName.value, n: index.value + 1, total: total.value }))
const reciterName = computed(() => {
  const reciter = getReciterById(unref(bag.reciterId))
  return locale.value === 'ar' ? reciter.labelAr : reciter.label
})
const audioError = computed(() => unref(bag.audioError))

// Hiding or showing removes the button that was pressed: the focus moves to the one that undoes it.
const showButton = ref(null)
const hideButton = ref(null)
async function hide() {
  setPlayerState('hidden')
  await nextTick()
  showButton.value?.focus()
}
async function show() {
  setPlayerState('normal')
  await nextTick()
  hideButton.value?.focus()
}

// Leaving the page closes the full screen, so coming back does not cover it.
onBeforeUnmount(() => {
  if (playerState.value === 'open') closePlayer()
})
</script>

<style scoped>
/* In a layer, so a utility such as `max-lg:hidden` still wins. */
@layer components {
  .round {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    color: rgb(var(--heading));
  }
  .round:hover:not(:disabled) { background-color: rgb(var(--panel)); }
  .round:disabled { opacity: 0.35; }
}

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
.meta { grid-area: 2 / 2 / 3 / 5; margin: 4px 0 2px; text-align: center; line-height: 1.35; }
/* Above the slider's 44px target, which reaches into this row. */
.hide, .open { position: relative; z-index: 2; margin-top: 4px; }
.hide { grid-area: 2 / 1; }
.open { grid-area: 2 / 5; }
.repeat { grid-area: 3 / 1; }
.previous { grid-area: 3 / 2; }
.play { grid-area: 3 / 3; }
.next { grid-area: 3 / 4; }
.speed { grid-area: 3 / 5; }

@media (min-width: 1024px) {
  .bar { display: flex; gap: 6px; padding: 10px 32px; }
  .meta { contain: none; flex: 1 1 200px; margin: 0; margin-inline-end: 16px; text-align: start; line-height: 1.5; }
  .progress { contain: none; flex: 2 1 0; min-width: 80px; margin-inline: 12px 24px; }
  .play { width: 56px; height: 56px; }
  .hide, .open { margin-top: 0; }
}
</style>
