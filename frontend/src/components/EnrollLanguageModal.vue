<template>
  <AppDialog :title="t('enroll.title')" :close-label="t('enroll.cancel')" @close="$emit('cancel')">
    <p class="mb-5">{{ t('enroll.subtitle', { track: trackTitle }) }}</p>

    <div class="space-y-2">
      <!-- Original -->
      <button
        type="button"
        :aria-pressed="selected === ''"
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-start transition-colors"
        :class="selected === '' ? 'border-highlight bg-panel' : 'border-divider hover:border-field'"
        @click="selected = ''"
      >
        <span>
          <span class="block font-medium text-heading">{{ t('enroll.original') }}</span>
          <span class="block text-sm">{{ t('enroll.originalHint') }}</span>
        </span>
        <span v-if="selected === ''" class="text-heading" aria-hidden="true">✓</span>
      </button>

      <!-- Languages -->
      <button
        v-for="lang in languages"
        :key="lang.code"
        type="button"
        :aria-pressed="selected === lang.code"
        class="flex min-h-11 w-full items-center justify-between gap-3 rounded-control border px-4 py-3 text-start transition-colors"
        :class="selected === lang.code ? 'border-highlight bg-panel' : 'border-divider hover:border-field'"
        @click="selected = lang.code"
      >
        <span>
          <span class="block font-medium text-heading">{{ lang.name }}</span>
          <span v-if="lang.native_name" class="block text-sm" :dir="lang.rtl ? 'rtl' : 'ltr'">{{ lang.native_name }}</span>
        </span>
        <span v-if="selected === lang.code" class="text-heading" aria-hidden="true">✓</span>
      </button>
    </div>

    <template #actions>
      <button type="button" class="athar-btn-secondary" @click="$emit('cancel')">{{ t('enroll.cancel') }}</button>
      <button type="button" class="athar-btn-main" :disabled="enrolling" @click="$emit('confirm', selected)">
        {{ enrolling ? t('enroll.enrolling') : t('enroll.confirm') }}
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/common/AppDialog.vue'

defineProps({
  trackTitle: { type: String, default: '' },
  languages: { type: Array, default: () => [] },
  enrolling: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel'])

const { t } = useI18n()
const selected = ref('')
</script>
