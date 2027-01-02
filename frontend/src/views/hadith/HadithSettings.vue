<!-- Reading settings: language, Arabic text size, copy. Opens beside the narration. -->
<template>
  <SheetPanel :title="t('hadith.settings')" @close="emit('close')">
    <div v-if="languages.length">
      <p class="mb-2 text-sm font-medium text-heading" aria-hidden="true">{{ t('hadith.language') }}</p>
      <HadithLanguageSelect class="block" :model-value="language" :languages="languages" @update:model-value="emit('language', $event)" />
    </div>
    <div class="flex items-center justify-between gap-4">
      <p class="text-sm font-medium text-heading">{{ t('hadith.textSize') }}</p>
      <div class="flex items-center rounded-full border border-field bg-card text-heading" role="group" :aria-label="t('hadith.textSize')">
        <button type="button" class="min-h-11 min-w-11 px-3 disabled:opacity-60" :disabled="arabicSize === 0" :aria-label="`A− ${t('hadith.smallerText')}`" @click="stepArabicSize(-1)">A−</button>
        <button type="button" class="min-h-11 min-w-11 px-3 text-base disabled:opacity-60" :disabled="arabicSize === 2" :aria-label="`A+ ${t('hadith.largerText')}`" @click="stepArabicSize(1)">A+</button>
      </div>
    </div>
    <button type="button" class="athar-btn-secondary w-full" :disabled="!canCopy" @click="emit('copy')">
      <i class="pi pi-copy" aria-hidden="true" />
      {{ copied ? t('hadith.copied') : t('hadith.copy') }}
    </button>
  </SheetPanel>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import SheetPanel from '@/components/common/SheetPanel.vue'
import HadithLanguageSelect from './HadithLanguageSelect.vue'
import { arabicSize, stepArabicSize } from './savedHadith.js'

defineProps({
  language: { type: String, default: '' },
  languages: { type: Array, default: () => [] },
  canCopy: { type: Boolean, default: false },
  copied: { type: Boolean, default: false },
})

const emit = defineEmits(['language', 'copy', 'close'])

const { t } = useI18n({ useScope: 'global' })
</script>
