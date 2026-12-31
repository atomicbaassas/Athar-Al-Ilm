<template>
  <button
    v-tooltip.bottom="label"
    type="button"
    class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
    :class="onBand ? 'border-quiet text-white' : 'border-field text-heading'"
    :aria-label="label"
    @click="toggle"
  >
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <template v-if="theme === 'dark'"><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" /></template>
      <path v-else d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z" />
    </svg>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTheme } from '@/composables/useTheme'

defineProps({ onBand: { type: Boolean, default: false } })
const { t } = useI18n({ useScope: 'global' })
const { theme, toggle } = useTheme()
const label = computed(() => (theme.value === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')))
</script>
