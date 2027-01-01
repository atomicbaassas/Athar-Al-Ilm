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

    <!-- Floating player card: it never touches the screen edges and leaves a clean margin for content. -->
    <div
      v-if="showBar"
      class="fixed bottom-3 left-3 right-3 z-40 overflow-hidden rounded-2xl border border-white/15 bg-band text-on-band shadow-xl sm:bottom-5 sm:left-6 sm:right-auto sm:w-full sm:max-w-[600px]"
      :style="{ marginBottom: 'env(safe-area-inset-bottom)' }"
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
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 touch-manipulation"
          :aria-label="t('player.previous')"
          @click="player.prev"
        >
          <i class="pi pi-step-backward" aria-hidden="true" />
        </button>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-40 touch-manipulation"
          :aria-label="t('player.next')" :disabled="!player.hasNext"
          @click="player.next"
        >
          <i class="pi pi-step-forward" aria-hidden="true" />
        </button>

        <div class="min-w-0 flex-1 px-2 text-start leading-[1.35]">
          <RouterLink
            :to="{ name: 'lesson', params: { lessonSlug: player.current.slug } }"
            class="block truncate font-medium !text-white"
          >
            {{ player.current.title }}
          </RouterLink>
          <p v-if="player.current.speaker" class="truncate text-xs text-on-band">
            {{ player.current.speaker }}
          </p>
        </div>

        <button
          type="button"
          class="hidden h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-2 text-sm font-medium tabular-nums text-white hover:bg-white/10 touch-manipulation sm:inline-flex"
          :aria-label="t('player.speed')"
          @click="player.cycleSpeed"
        >
          {{ player.speed === 1 ? '1×' : `${player.speed}×` }}
        </button>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 touch-manipulation"
          :aria-label="t('player.close')"
          @click="player.close"
        >
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime } from '@/utils/lessonAudio'

const props = defineProps({
  barHidden: { type: Boolean, default: false },
})

const { t } = useI18n()
const player = usePlayerStore()
const audioEl = ref(null)

const showBar = computed(() => player.hasItem && !props.barHidden)
const rangeValue = computed(() => (
  player.duration ? Math.round((player.position / player.duration) * 1000) : 0
))

function onSeek(event) {
  player.seek((Number(event.target.value) / 1000) * player.duration)
}

onMounted(() => player.attach(audioEl.value))
onBeforeUnmount(() => player.attach(null))
</script>
