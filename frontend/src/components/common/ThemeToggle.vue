<template>
  <button
    :title="label"
    type="button"
    class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
    :class="onBand ? 'border-quiet text-white' : 'border-field text-heading'"
    :aria-label="label"
    @click="toggle"
  >
    <i class="pi text-lg" :class="theme === 'dark' ? 'pi-sun' : 'pi-moon'" aria-hidden="true" />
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
