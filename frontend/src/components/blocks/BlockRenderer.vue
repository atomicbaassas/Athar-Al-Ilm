<template>
  <div class="space-y-4" :dir="dir">
    <div v-for="block in visibleBlocks" :key="block.order">

      <!-- Text -->
      <div v-if="block.type === 'text'">
        <p class="text-gray-700 leading-relaxed text-[1.05rem] whitespace-pre-line">
          {{ stripSiteBrand(block.body.text) }}
        </p>
        <p v-if="stripSiteBrand(block.body.source)" class="text-xs text-gray-500 mt-1.5">
          — {{ stripSiteBrand(block.body.source) }}
        </p>
      </div>

      <!-- Verse -->
      <div
        v-else-if="block.type === 'verse'"
        class="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-4 sm:px-6 sm:py-5"
      >
        <p class="text-2xl text-right arabic-text text-gray-900 leading-loose mb-3 font-medium">
          {{ block.body.arabic }}
        </p>
        <p class="text-gray-600 italic text-sm mb-2">"{{ block.body.translation }}"</p>
        <p class="text-xs text-emerald-700 font-medium">
          {{ t('lesson.surah') }} {{ block.body.surah }}, {{ t('lesson.ayah') }} {{ block.body.ayah }}
        </p>
      </div>

      <!-- Hadith -->
      <div
        v-else-if="block.type === 'hadith'"
        class="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-4 sm:px-6 sm:py-5"
      >
        <p class="text-gray-700 italic mb-3 leading-relaxed">"{{ block.body.text }}"</p>
        <p class="text-xs text-amber-700 font-medium">— {{ block.body.source }}</p>
        <p v-if="block.body.narrator" class="text-xs text-amber-600 mt-0.5">
          {{ t('lesson.narratedBy') }} {{ block.body.narrator }}
        </p>
      </div>

      <!-- Image -->
      <figure v-else-if="block.type === 'image'" class="rounded-2xl overflow-hidden">
        <img :src="block.body.url" :alt="block.body.caption || ''" class="w-full object-cover" />
        <figcaption v-if="block.body.caption" class="text-xs text-center text-gray-500 mt-2 px-2">
          {{ block.body.caption }}
        </figcaption>
      </figure>

      <!-- Video -->
      <div v-else-if="block.type === 'video'" class="rounded-2xl overflow-hidden bg-gray-900">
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
        <p v-if="block.body.caption" class="text-xs text-center text-gray-500 py-2 px-4">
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
      <div v-else-if="block.type === 'quiz'" class="border border-gray-200 rounded-2xl overflow-hidden">
        <div class="bg-gray-50 px-5 py-4 border-b border-gray-200">
          <p class="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{{ t('lesson.quickCheck') }}</p>
          <p :id="`quiz-question-${block.order}`" class="font-medium text-gray-900">{{ block.body.question }}</p>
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
            <CircleCheck
              v-if="quiz.answers[block.order].is_correct"
              class="inline-block w-4 h-4 align-text-bottom me-1"
              aria-hidden="true"
            />
            <CircleX
              v-else
              class="inline-block w-4 h-4 align-text-bottom me-1"
              aria-hidden="true"
            />
            {{ quiz.answers[block.order].is_correct ? t('lesson.quizCorrect') : t('lesson.quizIncorrect') }}
          </template>
          <template v-else-if="!canAnswer">{{ t('lesson.quizSignInHint') }}</template>
        </p>
        <div
          v-if="quiz.answers[block.order] && block.body.explanation"
          class="px-5 py-3 bg-blue-50 border-t border-blue-100 text-sm text-blue-800"
        >
          <span class="font-semibold">{{ t('lesson.explanation') }}: </span>{{ block.body.explanation }}
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { CircleCheck, CircleX } from '@lucide/vue'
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
    if (!props.canAnswer) return 'border-gray-200 text-gray-700 cursor-default'
    if (props.quiz.pending[blockOrder]) return 'border-gray-200 text-gray-500 cursor-wait'
    return 'border-gray-200 hover:border-emerald-300 hover:bg-emerald-50 text-gray-700 cursor-pointer'
  }
  if (idx === result.correct_index) return 'border-emerald-500 bg-emerald-50 text-emerald-800 cursor-default'
  if (idx === result.selected_index) return 'border-red-400 bg-red-50 text-red-700 cursor-default'
  return 'border-gray-100 text-gray-500 cursor-default'
}

function quizStatusClass(blockOrder) {
  if (props.quiz.errors[blockOrder]) return 'text-red-700'
  const result = props.quiz.answers[blockOrder]
  if (!result) return 'text-gray-500'
  return result.is_correct ? 'text-emerald-700' : 'text-red-700'
}
</script>
