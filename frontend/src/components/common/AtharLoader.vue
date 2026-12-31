<!-- The one loading sign. Render it with v-if while waiting; it stays blank for the first half second. -->
<template>
  <div role="status" class="flex flex-col items-center justify-center gap-3 text-center" :class="inline ? '' : 'py-16'">
    <template v-if="show">
      <img :src="onDark || theme === 'dark' ? '/logo-praying-marigold.svg' : '/logo-praying-navy.svg'" alt="" :width="inline ? 24 : 96" :height="inline ? 24 : 96">
      <span :class="inline ? 'sr-only' : ''">{{ label }}</span>
    </template>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useTheme } from '@/composables/useTheme'

defineProps({
  /** What is loading, such as "Opening Al-Fatihah". */
  label: { type: String, required: true },
  inline: { type: Boolean, default: false },
  onDark: { type: Boolean, default: false },
})
const { theme } = useTheme()
const show = ref(false)
let timer
onMounted(() => { timer = setTimeout(() => { show.value = true }, 500) })
onBeforeUnmount(() => clearTimeout(timer))
</script>
