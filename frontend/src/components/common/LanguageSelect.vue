<template>
  <select
    :value="locale"
    :aria-label="t('nav.language')"
    class="language-select min-h-11 rounded-full border ps-3.5"
    :class="onBand ? 'border-quiet bg-side-menu text-white' : 'border-field bg-card text-heading'"
    @change="choose($event.target)"
  >
    <option v-for="code in ['en', 'sw', 'ar']" :key="code" :value="code">{{ localeLabel(code) }}</option>
  </select>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { localeLabel, setLocale } from '@/i18n'

defineProps({ onBand: { type: Boolean, default: false } })
const { t, locale } = useI18n({ useScope: 'global' })

async function choose(select) {
  // Not applied (file failed, or a later choice won): show the language still in use.
  if (!(await setLocale(select.value))) select.value = locale.value
}
</script>
