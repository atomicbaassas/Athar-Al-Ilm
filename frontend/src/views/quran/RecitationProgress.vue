<!--
  Where the recitation is: one segment per ayah up to 20 ayat, one line above that. The current ayah
  fills as it is recited, and the slider over it moves within that ayah. `line` is the bare 3px line.
  The parent sets the height with --bar.
-->
<template>
  <div v-if="line" aria-hidden="true" class="h-[3px] bg-track">
    <div data-fill class="h-full bg-highlight" :style="{ width: `${overall}%` }" />
  </div>
  <div v-else class="relative">
    <input
      type="range"
      min="0"
      max="100"
      step="1"
      class="peer absolute inset-x-0 top-1/2 z-[1] m-0 h-11 w-full -translate-y-1/2 cursor-pointer opacity-0 disabled:cursor-default"
      :value="Math.round(progress)"
      :disabled="playingVerse == null"
      :aria-label="t('quran.player.position')"
      :aria-valuetext="`${Math.round(progress)}%`"
      @input="bag.seekProgress(Number($event.target.value))"
    >
    <div aria-hidden="true" class="flex h-(--bar,6px) gap-1 rounded-full peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-4 peer-focus-visible:outline-focus peer-focus-visible:outline-solid">
      <span
        v-for="(fill, i) in fills"
        :key="i"
        :data-segment="segmented ? '' : undefined"
        class="flex-1 overflow-hidden rounded-full bg-track"
      >
        <span class="block h-full bg-highlight" :style="{ width: `${fill}%` }" />
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { usePlayer } from './playerState'

defineProps({
  line: { type: Boolean, default: false },
})

const { bag, t, total, index, playingVerse, progress } = usePlayer()

const segmented = computed(() => total.value <= 20)
const overall = computed(() => (total.value ? ((index.value + progress.value / 100) / total.value) * 100 : 0))
const fills = computed(() => {
  if (!segmented.value) return [overall.value]
  return Array.from({ length: total.value }, (_, i) => (i < index.value ? 100 : i === index.value ? progress.value : 0))
})
</script>
