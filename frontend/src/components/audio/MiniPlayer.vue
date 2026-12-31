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

    <div
      v-if="showBar"
      class="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-band text-on-band"
      style="padding-bottom: env(safe-area-inset-bottom)"
      role="region"
      :aria-label="t('player.label')"
    >
      <div class="mx-auto flex max-w-4xl flex-wrap items-center gap-x-1 px-3 pb-1 sm:gap-x-2 sm:px-4">
        <input
          type="range"
          min="0"
          max="1000"
          step="1"
          :value="rangeValue"
          :aria-label="t('player.seek')"
          :aria-valuetext="formatAudioTime(player.position)"
          class="order-first block h-5 w-full basis-full accent-highlight touch-manipulation"
          :disabled="!player.duration"
          @input="onSeek"
        />

        <div class="order-first min-w-0 basis-full px-1 sm:order-none sm:basis-auto sm:flex-1 sm:px-2">
          <RouterLink
            :to="{ name: 'lesson', params: { lessonSlug: player.current.slug } }"
            class="block truncate font-medium leading-6 !text-white"
          >
            {{ player.current.title }}
          </RouterLink>
          <p class="truncate text-sm leading-5">
            <span v-if="player.current.speaker">{{ player.current.speaker }} · </span>
            <span class="tabular-nums">{{ formatAudioTime(player.position) }} / {{ formatAudioTime(player.duration) }}</span>
          </p>
        </div>

        <div class="flex w-full items-center justify-between sm:w-auto sm:justify-start sm:gap-1">
          <button
            type="button"
            class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-40 touch-manipulation"
            :aria-label="t('player.previous')"
            @click="player.prev"
          >
            <i class="pi pi-step-backward" aria-hidden="true" />
          </button>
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
            class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-40 touch-manipulation"
            :aria-label="t('player.next')" :disabled="!player.hasNext"
            @click="player.next"
          >
            <i class="pi pi-step-forward" aria-hidden="true" />
          </button>
          <button
            type="button"
            class="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-full px-2 text-sm font-medium tabular-nums text-white hover:bg-white/10 touch-manipulation"
            :aria-label="t('player.speed')"
            @click="player.cycleSpeed"
          >
            {{ player.speed === 1 ? '1×' : `${player.speed}×` }}
          </button>
          <button
            type="button"
            class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/10 disabled:opacity-40 touch-manipulation"
            :aria-label="t('player.close')"
            @click="player.close"
          >
            <i class="pi pi-times" aria-hidden="true" />
          </button>
        </div>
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
