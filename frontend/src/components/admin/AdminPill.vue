<!-- State of a record. on: live or active; off: draft, paused, off; note: anything that needs a look. -->
<template>
  <span class="inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium" :class="TONES[tone]"><slot /></span>
</template>

<script setup>
const TONES = { on: 'bg-navy text-on-navy', off: 'bg-panel text-body', note: 'bg-highlight text-on-highlight' }
defineProps({ tone: { type: String, default: 'off' } })
</script>
