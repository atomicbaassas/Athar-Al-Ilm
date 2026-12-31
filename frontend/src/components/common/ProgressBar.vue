<template>
  <div
    class="w-full overflow-hidden rounded-full bg-track"
    :class="size === 'md' ? 'h-2.5' : 'h-2'"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-label="label || undefined"
  >
    <div
      class="h-full rounded-full transition-[width] duration-500 ease-out"
      :class="percent === 100 ? 'bg-navy' : 'bg-navy'"
      :style="{ width: width }"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  value: { type: Number, default: 0 },
  size: { type: String, default: 'sm' },
  label: { type: String, default: '' },
})

const percent = computed(() => Math.min(100, Math.max(0, Math.round(Number(props.value) || 0))))
// Any progress at all stays visible: 1 of 89 lessons would otherwise be an invisible sliver.
const width = computed(() => (props.value > 0 ? `max(0.5rem, ${percent.value}%)` : '0%'))
</script>
