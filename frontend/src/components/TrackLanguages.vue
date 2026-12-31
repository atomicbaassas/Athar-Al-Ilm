<template>
  <div v-if="languages?.length" class="flex flex-wrap items-center gap-1.5 min-w-0" :title="title">
    <Languages class="w-3.5 h-3.5 text-brand shrink-0" aria-hidden="true" />
    <span
      v-for="l in shown"
      :key="l.code"
      :dir="l.rtl ? 'rtl' : 'ltr'"
      class="text-xs leading-none font-medium text-gray-600 border border-gray-200 px-1.5 py-1 rounded whitespace-nowrap"
    >
      {{ l.native_name || l.name }}
    </span>
    <span v-if="extra > 0" class="text-xs text-gray-500">+{{ extra }}</span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Languages } from '@lucide/vue'

const props = defineProps({
  languages: { type: Array, default: () => [] },
  max: { type: Number, default: 3 },
  title: { type: String, default: '' },
})

const shown = computed(() => props.languages.slice(0, props.max))
const extra = computed(() => Math.max(0, props.languages.length - props.max))
</script>
