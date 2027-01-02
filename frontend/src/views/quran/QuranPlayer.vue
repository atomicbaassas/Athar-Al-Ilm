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
          <button type="button" class="player-btn h-11 w-11" :aria-label="playLabel" @click="bag.toggleStickyPlay()">
            <svg width="19" height="19" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
          </button>
          <button type="button" class="flex min-h-11 min-w-0 flex-1 items-center rounded-control text-start text-sm text-heading" @click="setPlayerState('open')">
            <span class="truncate">{{ position }}</span>
            <span class="sr-only">. {{ t('quran.player.open') }}</span>
          </button>
          <PlayerSize state="hidden" />
        </div>
      </template>

      <PlayerBar v-else>
        <template #meta>
          <p v-if="audioError" class="text-danger" role="alert">{{ audioError }}</p>
          <ReciterPicker>
            <span v-if="!audioError" class="max-w-full truncate">
              <span class="lg:hidden">{{ t('quran.player.ayahOf', { n: index + 1, total }) }}</span>
              <span class="max-lg:hidden">{{ position }}</span>
              <span v-if="repeatMode !== 'off'"> · {{ repeatLabel }}</span>
            </span>
          </ReciterPicker>
        </template>

        <button type="button" class="athar-icon-btn max-lg:hidden" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
          <i class="pi pi-share-alt" aria-hidden="true" />
        </button>
        <button type="button" class="athar-icon-btn max-lg:hidden" :aria-label="t('quran.player.settings')" :title="t('quran.player.settings')" @click="emit('settings')">
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
        <PlayerSize state="normal" />
      </PlayerBar>
    </section>

    <QuranPlayerOpen v-if="playerState === 'open'" @settings="emit('settings')" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, unref } from 'vue'
import PlayerBar from './PlayerBar.vue'
import PlayerSize from './PlayerSize.vue'
import QuranPlayerOpen from './QuranPlayerOpen.vue'
import ReciterPicker from './ReciterPicker.vue'
import RecitationProgress from './RecitationProgress.vue'
import { closePlayer, ICONS, openedFrom, playerState, setPlayerState, usePlayer } from './playerState'

const emit = defineEmits(['settings'])

const { bag, t, total, index, isPlaying, surahName, repeatMode, repeatLabel, share } = usePlayer()

// The bar stays under the open player, so the focus can go back to the button that opened it.
const shown = computed(() => (playerState.value === 'open' ? openedFrom.value : playerState.value))
const playLabel = computed(() => t(isPlaying.value ? 'quran.pause' : 'quran.playSurah'))
const position = computed(() => t('quran.player.surahAyah', { surah: surahName.value, n: index.value + 1, total: total.value }))
const audioError = computed(() => unref(bag.audioError))

// Leaving the page closes the full screen, so coming back does not cover it.
onBeforeUnmount(() => {
  if (playerState.value === 'open') closePlayer()
})
</script>
