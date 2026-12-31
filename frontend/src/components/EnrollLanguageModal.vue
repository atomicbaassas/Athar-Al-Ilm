<template>
  <div class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="$emit('cancel')">
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="t('enroll.title')"
      tabindex="-1"
      class="bg-card rounded-2xl shadow-2xl max-w-md w-full p-6 focus:outline-none"
    >
      <h3 class="font-semibold text-heading text-lg mb-1">{{ t('enroll.title') }}</h3>
      <p class="text-sm text-body mb-5">{{ t('enroll.subtitle', { track: trackTitle }) }}</p>

      <div class="space-y-2 max-h-72 overflow-y-auto -mx-1 px-1">
        <!-- Original -->
        <button
          type="button"
          @click="selected = ''"
          class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors"
          :class="selected === '' ? 'border-heading bg-panel' : 'border-divider hover:border-field'"
        >
          <span>
            <span class="block text-sm font-semibold text-heading">{{ t('enroll.original') }}</span>
            <span class="block text-xs text-faint">{{ t('enroll.originalHint') }}</span>
          </span>
          <span v-if="selected === ''" class="text-heading">✓</span>
        </button>

        <!-- Languages -->
        <button
          v-for="lang in languages"
          :key="lang.code"
          type="button"
          @click="selected = lang.code"
          class="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left transition-colors"
          :class="selected === lang.code ? 'border-heading bg-panel' : 'border-divider hover:border-field'"
        >
          <span>
            <span class="block text-sm font-semibold text-heading">{{ lang.name }}</span>
            <span v-if="lang.native_name" class="block text-xs text-faint" :dir="lang.rtl ? 'rtl' : 'ltr'">{{ lang.native_name }}</span>
          </span>
          <span v-if="selected === lang.code" class="text-heading">✓</span>
        </button>
      </div>

      <div class="flex gap-3 mt-6">
        <button @click="$emit('cancel')" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors">
          {{ t('enroll.cancel') }}
        </button>
        <button :disabled="enrolling" @click="$emit('confirm', selected)"
          class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-on-navy text-sm font-semibold rounded-xl transition-colors">
          {{ enrolling ? t('enroll.enrolling') : t('enroll.confirm') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, toRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useModalA11y } from '@/composables/useModalA11y'

const props = defineProps({
  show: { type: Boolean, default: true },
  trackTitle: { type: String, default: '' },
  languages: { type: Array, default: () => [] },
  enrolling: { type: Boolean, default: false },
})
const emit = defineEmits(['confirm', 'cancel'])

const { t } = useI18n()
const selected = ref('')

useModalA11y(toRef(props, 'show'), () => emit('cancel'))
</script>
