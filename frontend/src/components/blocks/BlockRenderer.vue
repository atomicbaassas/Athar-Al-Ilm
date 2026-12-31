<template>
  <div class="space-y-4" :dir="dir">
    <div v-for="block in visibleBlocks" :key="block.order">

      <!-- Text -->
      <div v-if="block.type === 'text'">
        <p class="text-body leading-relaxed text-[1.05rem] whitespace-pre-line">
          {{ stripSiteBrand(block.body.text) }}
        </p>
        <p v-if="stripSiteBrand(block.body.source)" class="text-xs text-body mt-1.5">
          — {{ stripSiteBrand(block.body.source) }}
        </p>
      </div>

      <!-- Verse -->
      <div
        v-else-if="block.type === 'verse'"
        class="bg-panel border-l-4 rtl:border-l-0 rtl:border-r-4 border-heading rounded-r-2xl rtl:rounded-r-none rtl:rounded-l-2xl px-4 py-4 sm:px-6 sm:py-5"
      >
        <p class="text-2xl text-right arabic-text text-heading leading-loose mb-3 font-medium">
          {{ block.body.arabic }}
        </p>
        <p class="text-body italic text-sm mb-2">"{{ block.body.translation }}"</p>
        <p class="text-xs text-heading font-medium">
          {{ t('lesson.surah') }} {{ block.body.surah }}, {{ t('lesson.ayah') }} {{ block.body.ayah }}
        </p>
      </div>

      <!-- Hadith -->
      <div
        v-else-if="block.type === 'hadith'"
        class="bg-warn-bg border-l-4 rtl:border-l-0 rtl:border-r-4 border-highlight rounded-r-2xl rtl:rounded-r-none rtl:rounded-l-2xl px-4 py-4 sm:px-6 sm:py-5"
      >
        <p class="text-body italic mb-3 leading-relaxed">"{{ block.body.text }}"</p>
        <p class="text-xs text-warn font-medium">— {{ block.body.source }}</p>
        <p v-if="block.body.narrator" class="text-xs text-warn mt-0.5">
          {{ t('lesson.narratedBy') }} {{ block.body.narrator }}
        </p>
      </div>

      <!-- Image -->
      <figure v-else-if="block.type === 'image'" class="rounded-2xl overflow-hidden">
        <img :src="block.body.url" :alt="block.body.caption || ''" class="w-full object-cover" />
        <figcaption v-if="block.body.caption" class="text-xs text-center text-body mt-2 px-2">
          {{ block.body.caption }}
        </figcaption>
      </figure>

      <!-- Video -->
      <div v-else-if="block.type === 'video'" class="rounded-2xl overflow-hidden bg-band">
        <div v-if="youtubeId(block.body.url)" class="aspect-video">
          <iframe
            :src="`https://www.youtube.com/embed/${youtubeId(block.body.url)}`"
            class="w-full h-full"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
          />
        </div>
        <video v-else controls class="w-full aspect-video">
          <source :src="block.body.url" />
        </video>
        <p v-if="block.body.caption" class="text-xs text-center text-body py-2 px-4">
          {{ block.body.caption }}
        </p>
      </div>

      <!-- Audio lecture -->
      <LessonAudioPlayer
        v-else-if="block.type === 'audio'"
        :url="block.body.url"
        :speaker="block.body.speaker"
        :caption="stripSiteBrand(block.body.caption)"
        :source="block.body.source"
        :lesson-slug="lessonSlug"
        :lesson-title="lessonTitle"
        :track-slug="trackSlug"
      />

      <!-- Quiz -->
      <div v-else-if="block.type === 'quiz'" class="border border-divider rounded-2xl overflow-hidden">
        <div class="bg-panel px-5 py-4 border-b border-divider">
          <p class="text-xs font-semibold text-body uppercase tracking-wide mb-1">{{ t('lesson.quickCheck') }}</p>
          <p :id="`quiz-question-${block.order}`" class="font-medium text-heading">{{ block.body.question }}</p>
        </div>
        <div class="p-4 space-y-2" role="group" :aria-labelledby="`quiz-question-${block.order}`">
          <button
            v-for="(option, idx) in block.body.options"
            :key="idx"
            type="button"
            :disabled="quizLocked(block.order)"
            :aria-pressed="quiz.answers[block.order]?.selected_index === idx ? 'true' : 'false'"
            @click="chooseQuiz(block.order, idx)"
            class="w-full text-start px-4 py-3 rounded-xl border text-sm transition-all min-h-11"
            :class="quizOptionClass(block.order, idx)"
          >
            <span class="font-medium me-2">{{ ['A', 'B', 'C', 'D'][idx] }}.</span>
            {{ option }}
          </button>
        </div>
        <p
          class="px-5 pb-3 text-sm font-medium"
          :class="quizStatusClass(block.order)"
          role="status"
          aria-live="polite"
        >
          <template v-if="quiz.pending[block.order]">{{ t('lesson.quizSaving') }}</template>
          <template v-else-if="quiz.errors[block.order]">{{ t('lesson.quizSaveError') }}</template>
          <template v-else-if="quiz.answers[block.order]">
            <i
              :class="quiz.answers[block.order].is_correct ? 'pi pi-check-circle' : 'pi pi-times-circle'"
              aria-hidden="true"
            />
            {{ quiz.answers[block.order].is_correct ? t('lesson.quizCorrect') : t('lesson.quizIncorrect') }}
          </template>
          <template v-else-if="!canAnswer">{{ t('lesson.quizSignInHint') }}</template>
        </p>
        <div
          v-if="quiz.answers[block.order] && block.body.explanation"
          class="px-5 py-3 bg-panel border-t border-divider text-sm text-heading"
        >
          <span class="font-semibold">{{ t('lesson.explanation') }}: </span>{{ block.body.explanation }}
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import LessonAudioPlayer from '@/components/blocks/LessonAudioPlayer.vue'
import { lessonSpeaker, isSpeakerPlaceholder } from '@/components/blocks/speakerRepeat'
import { stripSiteBrand } from '@/utils/stripSiteBrand'

const props = defineProps({
  blocks: { type: Array, default: () => [] },
  dir: { type: String, default: 'ltr' },
  lessonSlug: { type: String, default: '' },
  lessonTitle: { type: String, default: '' },
  trackSlug: { type: String, default: '' },
  // { answers, pending, errors } keyed by block order, owned by the parent.
  // The server is the only source of the correct answer.
  quiz: {
    type: Object,
    default: () => ({ answers: {}, pending: {}, errors: {} }),
  },
  canAnswer: { type: Boolean, default: false },
})
const emit = defineEmits(['quiz-answer'])

const { t } = useI18n()

// The importer's "Sikiliza somo la … Mhutubu: …" line repeats the speaker; hide only that exact line.
const visibleBlocks = computed(() => {
  const speaker = lessonSpeaker(props.blocks, props.lessonTitle)
  return props.blocks.filter(block => !(
    block.type === 'text' && isSpeakerPlaceholder(block.body?.text, props.lessonTitle, speaker)
  ))
})

function youtubeId(url) {
  if (!url) return null
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/)
  return match ? match[1] : null
}

function quizLocked(blockOrder) {
  return !props.canAnswer || !!props.quiz.answers[blockOrder] || !!props.quiz.pending[blockOrder]
}

function chooseQuiz(blockOrder, selectedIndex) {
  if (quizLocked(blockOrder)) return
  emit('quiz-answer', { blockOrder, selectedIndex })
}

function quizOptionClass(blockOrder, idx) {
  const result = props.quiz.answers[blockOrder]
  if (!result) {
    if (!props.canAnswer) return 'border-divider text-body cursor-default'
    if (props.quiz.pending[blockOrder]) return 'border-divider text-body cursor-wait'
    return 'border-divider hover:border-divider hover:bg-panel text-body cursor-pointer'
  }
  if (idx === result.correct_index) return 'border-heading bg-panel text-heading cursor-default'
  if (idx === result.selected_index) return 'border-danger bg-danger-bg text-danger cursor-default'
  return 'border-divider text-body cursor-default'
}

function quizStatusClass(blockOrder) {
  if (props.quiz.errors[blockOrder]) return 'text-danger'
  const result = props.quiz.answers[blockOrder]
  if (!result) return 'text-body'
  return result.is_correct ? 'text-heading' : 'text-danger'
}
</script>
