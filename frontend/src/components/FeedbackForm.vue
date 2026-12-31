<template>
  <AppDialog
    v-if="show"
    :title="t('feedback.trackCompleted')"
    :close-label="t('feedback.skip')"
    @close="$emit('close')"
  >
    <p class="text-center">{{ t('feedback.leaveReview') }}</p>

    <p class="mt-4 text-center font-medium text-heading">{{ t('feedback.rating') }}</p>
    <div class="mb-4 flex justify-center gap-1" role="group" :aria-label="t('feedback.rating')">
      <button
        v-for="n in 5" :key="n"
        type="button"
        class="flex h-11 w-11 items-center justify-center rounded-full motion-safe:transition-transform motion-safe:hover:scale-110"
        :aria-label="String(n)"
        :aria-pressed="rating === n"
        @click="rating = n"
        @mouseenter="hover = n"
        @mouseleave="hover = 0"
      >
        <svg class="h-9 w-9" :class="(hover || rating) >= n ? 'text-warn' : 'text-faint'"
          fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
        </svg>
      </button>
    </div>

    <label for="feedback-comment" class="mb-1.5 block font-medium text-heading">{{ t('feedback.comment') }}</label>
    <textarea
      id="feedback-comment"
      v-model="comment"
      :placeholder="t('feedback.commentPlaceholder')"
      rows="3"
      maxlength="2000"
      class="athar-control resize-none py-3"
    />

    <p v-if="error" class="mt-2 text-danger" role="alert">{{ error }}</p>

    <template #actions>
      <button type="button" class="athar-btn-secondary" @click="$emit('close')">
        {{ t('feedback.skip') }}
      </button>
      <button type="button" class="athar-btn-main" :disabled="!rating || submitting" @click="submit">
        {{ submitting ? t('feedback.sending') : t('feedback.submit') }}
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { feedbackApi } from '@/api/feedback'
import AppDialog from '@/components/common/AppDialog.vue'

const props = defineProps({
  show: { type: Boolean, default: false },
  trackSlug: { type: String, required: true },
  trackTitle: { type: String, default: '' },
})
const emit = defineEmits(['close', 'submitted'])
const { t } = useI18n()

const rating = ref(0)
const hover = ref(0)
const comment = ref('')
const submitting = ref(false)
const error = ref('')

// Reset when the dialog is (re)opened.
watch(() => props.show, (open) => {
  if (open) { rating.value = 0; hover.value = 0; comment.value = ''; error.value = ''; submitting.value = false }
})

async function submit() {
  if (!rating.value) return
  submitting.value = true
  error.value = ''
  try {
    await feedbackApi.submit(props.trackSlug, { rating: rating.value, comment: comment.value.trim() })
    emit('submitted', { rating: rating.value })
  } catch {
    error.value = t('feedback.error')
    submitting.value = false
  }
}
</script>
