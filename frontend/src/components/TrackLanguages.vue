<template>
  <div v-if="languages?.length" class="flex flex-wrap items-center gap-1.5 min-w-0" :title="title">
    <i class="pi pi-language text-sm shrink-0" aria-hidden="true" />
    <span
      v-for="l in shown"
      :key="l.code"
      :dir="l.rtl ? 'rtl' : 'ltr'"
      class="whitespace-nowrap rounded-full border border-current px-2.5 py-1 text-sm font-medium leading-none"
    >
      {{ l.native_name || l.name }}
    </span>
    <span v-if="extra > 0" class="text-sm">+{{ extra }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  languages: { type: Array, default: () => [] },
  max: { type: Number, default: 3 },
  title: { type: String, default: '' },
})

const shown = computed(() => props.languages.slice(0, props.max))
const extra = computed(() => Math.max(0, props.languages.length - props.max))
</script>
