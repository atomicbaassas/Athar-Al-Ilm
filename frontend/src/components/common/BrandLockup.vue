<template>
  <RouterLink
    :to="to"
    class="inline-flex min-h-11 min-w-0 shrink-0 items-center gap-2.5 text-lg font-semibold"
    :class="onBand ? 'text-white' : 'text-heading hover:text-link-hover'"
    :aria-label="t('brand.lockup')"
  >
    <svg width="38" height="38" viewBox="0 0 100 100" class="shrink-0" :class="onBand ? 'text-highlight' : 'text-heading'" aria-hidden="true"><path d="M28 78 V42 A22 22 0 0 1 72 42 V78" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" /><circle cx="50" cy="52" r="7" fill="currentColor" /></svg>
    <span class="truncate">{{ t('brand.lockup') }}</span>
  </RouterLink>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  to: { type: String, default: '/' },
  /** White name and marigold mark, for navy backgrounds. */
  onBand: { type: Boolean, default: false },
})

const { t } = useI18n({ useScope: 'global' })
</script>
