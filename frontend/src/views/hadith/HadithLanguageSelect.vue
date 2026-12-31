<!-- Reading language for the narrations. Sits beside the search field. -->
<template>
  <label class="min-w-0">
    <span class="sr-only">{{ t('hadith.language') }}</span>
    <select
      class="athar-control"
      data-testid="hadith-language"
      :value="modelValue"
      @change="emit('update:modelValue', $event.target.value)"
    >
      <option v-for="lang in languages" :key="lang.code" :value="lang.code" :lang="lang.code">{{ lang.native }}</option>
    </select>
  </label>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })

defineProps({
  modelValue: { type: String, required: true },
  languages: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])
</script>
