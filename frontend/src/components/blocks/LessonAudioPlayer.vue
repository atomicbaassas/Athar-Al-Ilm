<template>
  <div class="athar-card">
    <div class="flex items-center gap-3">
      <button
        type="button"
        class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B3D2E] text-white shadow-sm touch-manipulation disabled:opacity-40"
        :aria-label="playing ? t('lesson.pause') : t('lesson.play')"
        :disabled="!url"
        @click="toggle"
      >
        <Pause v-if="playing" class="h-4 w-4 fill-current" aria-hidden="true" />
        <Play v-else class="h-4 w-4 fill-current" aria-hidden="true" />
      </button>

      <div class="min-w-0 flex-1">
        <p v-if="speaker" class="truncate text-xs font-semibold uppercase tracking-wide text-[#0B3D2E]">
          {{ speaker }}
        </p>
        <p v-if="caption" class="truncate text-sm text-gray-800">{{ caption }}</p>
        <input
          type="range"
          min="0"
          max="1000"
          step="1"
          :value="rangeValue"
          :aria-label="t('lesson.seek')"
          :aria-valuetext="formatAudioTime(current)"
          class="mt-2 h-11 w-full accent-[#0B3D2E] touch-manipulation"
          :disabled="!isCurrent || !duration"
          @input="onSeek"
        />
        <div class="mt-1 flex justify-between text-xs tabular-nums text-gray-500">
          <span>{{ formatAudioTime(current) }}</span>
          <span>{{ formatAudioTime(duration) }}</span>
        </div>
      </div>

      <button
        type="button"
        class="inline-flex h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-[#0B3D2E]/20 px-2 text-sm font-semibold tabular-nums text-[#0B3D2E] touch-manipulation"
        :aria-label="t('lesson.playbackSpeed')"
        @click="player.cycleSpeed"
      >
        {{ player.speed === 1 ? '1×' : `${player.speed}×` }}
      </button>
    </div>

    <p v-if="showResume" class="mt-3 text-xs text-[#0B3D2E]">
      {{ t('lesson.resumedAt', { time: formatAudioTime(player.resumedAt) }) }}
    </p>
    <p v-if="attribution" class="mt-2 text-xs text-gray-500">— {{ attribution }}</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Pause, Play } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { stripSiteBrand } from '@/utils/stripSiteBrand'
import { formatAudioTime, loadAudioDuration } from '@/utils/lessonAudio'
import { usePlayerStore } from '@/stores/player'

const props = defineProps({
  url: { type: String, default: '' },
  speaker: { type: String, default: '' },
  caption: { type: String, default: '' },
  source: { type: String, default: '' },
  lessonSlug: { type: String, default: '' },
  lessonTitle: { type: String, default: '' },
  trackSlug: { type: String, default: '' },
})

const { t } = useI18n()
const player = usePlayerStore()

// This block drives the shared player; it never owns a sound of its own.
const isCurrent = computed(() => !!props.url && player.current?.url === props.url)
const playing = computed(() => isCurrent.value && player.playing)
const current = computed(() => (isCurrent.value ? player.position : 0))
const duration = computed(() => {
  void player.listenVersion
  return isCurrent.value ? player.duration : loadAudioDuration(props.url)
})
const showResume = computed(() => isCurrent.value && !player.playing && player.resumedAt > 0)

const attribution = computed(() => stripSiteBrand(props.source))
const rangeValue = computed(() => (
  duration.value ? Math.round((current.value / duration.value) * 1000) : 0
))

function toggle() {
  if (!props.url) return
  if (isCurrent.value) {
    player.toggle()
    return
  }
  player.playQueue([{
    slug: props.lessonSlug,
    title: props.lessonTitle || props.caption,
    url: props.url,
    speaker: props.speaker,
    trackSlug: props.trackSlug,
  }], 0)
}

function onSeek(event) {
  player.seek((Number(event.target.value) / 1000) * duration.value)
}
</script>
