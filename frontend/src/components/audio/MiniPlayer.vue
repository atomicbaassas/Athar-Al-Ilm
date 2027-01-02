<template>
  <div>
    <!-- The only <audio> element on the site. Stays mounted across routes so playback never stops. -->
    <audio
      ref="audioEl"
      class="hidden"
      aria-hidden="true"
      preload="metadata"
      @loadedmetadata="player.onLoaded"
      @timeupdate="player.onTime"
      @play="player.onPlay"
      @pause="player.onPause"
      @ended="player.onEnded"
    />

    <!-- Floating player card: open the full player by tapping the lesson artwork or title. -->
    <div
      v-if="showBar"
      class="fixed bottom-[calc(var(--phone-bar,0px)_+_0.75rem)] left-3 right-3 z-40 overflow-hidden rounded-card border border-white/15 bg-band text-on-band shadow-xl sm:bottom-[calc(var(--phone-bar,0px)_+_1.25rem)] sm:left-6 sm:right-auto sm:w-full sm:max-w-[600px]"
      role="region"
      :aria-label="t('player.label')"
    >
      <div class="flex items-center gap-3 px-4 pt-1">
        <input
          type="range"
          min="0"
          max="1000"
          step="1"
          :value="rangeValue"
          :aria-label="t('player.seek')"
          :aria-valuetext="formatAudioTime(player.position)"
          class="h-11 min-w-0 flex-1 accent-highlight touch-manipulation"
          :disabled="!player.duration"
          @input="onSeek"
        />
        <span class="shrink-0 text-xs tabular-nums text-on-band">{{ formatAudioTime(player.position) }} / {{ formatAudioTime(player.duration) }}</span>
      </div>

      <div class="flex items-center gap-1 px-2.5 pb-2 sm:gap-1.5 sm:px-3">
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight touch-manipulation"
          :aria-label="player.playing ? t('player.pause') : t('player.play')"
          @click="player.toggle"
        >
          <i :class="player.playing ? 'pi pi-pause' : 'pi pi-play'" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight touch-manipulation"
          :class="player.hasItem ? 'sm:inline-flex' : ''"
          :aria-label="t('player.previous')"
          @click="player.prev"
        >
          <i class="pi pi-step-backward" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight disabled:opacity-40 touch-manipulation"
          :class="player.hasItem ? 'sm:inline-flex' : ''"
          :aria-label="t('player.next')" :disabled="!player.hasNext"
          @click="player.next"
        >
          <i class="pi pi-step-forward" aria-hidden="true" />
        </button>

        <!-- Title / artwork zone opens full-screen controls (44px+ tap area). -->
        <button
          type="button"
          class="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-control px-1.5 text-start hover:text-highlight"
          :aria-label="t('player.expand')"
          :aria-expanded="fullOpen ? 'true' : 'false'"
          @click="fullOpen = true"
        >
          <img src="/icons/player-artwork-192.png" alt="" width="40" height="40" class="h-10 w-10 shrink-0 rounded-control ring-1 ring-white/10" aria-hidden="true" />
          <span class="min-w-0 flex-1 leading-[1.35]">
            <span class="block truncate font-medium text-white">{{ player.current.title }}</span>
            <span v-if="player.current.speaker" class="block truncate text-xs text-on-band">{{ player.current.speaker }}</span>
          </span>
          <i class="pi pi-chevron-up hidden text-xs text-on-band min-[420px]:block" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight touch-manipulation"
          :aria-label="t('player.speed')"
          @click="player.cycleSpeed"
        >
          <span class="text-xs font-semibold tabular-nums">{{ player.speed === 1 ? '1×' : `${player.speed}×` }}</span>
        </button>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:text-highlight touch-manipulation"
          :aria-label="t('player.close')"
          @click="player.close"
        >
          <i class="pi pi-times text-sm" aria-hidden="true" />
        </button>
      </div>
    </div>

    <FullScreenPlayer v-if="fullOpen && showBar" @close="fullOpen = false" />
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime } from '@/utils/lessonAudio'
import FullScreenPlayer from './FullScreenPlayer.vue'

const props = defineProps({
  barHidden: { type: Boolean, default: false },
})

const { t } = useI18n()
const player = usePlayerStore()
const audioEl = ref(null)
const fullOpen = ref(false)

const showBar = computed(() => player.hasItem && !props.barHidden)
const rangeValue = computed(() => (
  player.duration ? Math.round((player.position / player.duration) * 1000) : 0
))

watch(showBar, (visible) => { if (!visible) fullOpen.value = false })

function onSeek(event) {
  player.seek((Number(event.target.value) / 1000) * player.duration)
}

onMounted(() => player.attach(audioEl.value))
onBeforeUnmount(() => player.attach(null))
</script>
