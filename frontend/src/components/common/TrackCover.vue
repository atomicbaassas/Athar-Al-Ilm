<!-- The arch cover on a track card. Even cards are navy with a marigold arch, odd ones the reverse. -->
<template>
  <div class="relative isolate flex h-[230px] items-end justify-center overflow-hidden" :class="odd ? 'bg-highlight' : 'bg-cover-navy'" aria-hidden="true">
    <div v-if="!odd" class="pattern-tile absolute inset-0 -z-10 bg-[length:118px_118px]" />
    <div class="dock-grow relative isolate flex h-[182px] w-[148px] items-center justify-center overflow-hidden rounded-t-full" :class="odd ? 'bg-[#061238] text-highlight' : 'bg-highlight text-[#061238]'">
      <div v-if="odd" class="pattern-tile absolute inset-0 -z-10 bg-[length:196px_196px]" />
      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 16v-3a8 8 0 0 1 16 0v3M4 15h3v5H4zM20 15h-3v5h3z" /></svg>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ index: { type: Number, default: 0 } })
const odd = computed(() => props.index % 2 === 1)
</script>
