<template>
  <!-- Pattern: Detail / Record -->
  <div>
    <!-- Reading progress bar (hidden when the page is too short to scroll) -->
    <div
      v-if="canScroll"
      class="fixed top-0 left-0 right-0 z-50 h-1 bg-panel overflow-hidden"
      role="progressbar"
      :aria-label="t('lesson.readingProgress')"
      aria-valuemin="0"
      aria-valuemax="100"
      :aria-valuenow="readingProgress"
    >
      <div
        class="h-full w-full bg-highlight transition-transform duration-100 ease-out"
        :class="contentDir === 'rtl' ? 'origin-right' : 'origin-left'"
        :style="{ transform: `scaleX(${readingProgress / 100})` }"
      />
    </div>

    <PageHeader
      v-if="!loading && !error && lesson"
      :title="lesson.title"
      :description="lesson.subject_title"
      :dir="contentDir"
    >
      <template #meta>
        <ul class="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          <li v-if="lesson.estimated_minutes" class="flex items-center gap-1.5">
            <i class="pi pi-clock text-sm" aria-hidden="true" />
            {{ lesson.estimated_minutes }} {{ t(hasAudio ? 'lesson.minListen' : 'lesson.minRead') }}
          </li>
          <li v-if="activeLangObj" class="flex items-center gap-1.5">
            <i class="pi pi-globe text-sm" aria-hidden="true" />
            {{ activeLangObj.name }}
          </li>
          <li v-if="progress.isCompleted(lesson.slug)" class="flex items-center gap-1.5 font-medium text-white">
            <i class="pi pi-check-circle text-sm" aria-hidden="true" />
            {{ t('lesson.completed') }}
          </li>
        </ul>
        <label
          v-if="lesson.available_languages?.length && features.isEnabled('ai_translation')"
          class="mt-4 inline-flex items-center gap-2"
        >
          <i class="pi pi-globe" aria-hidden="true" />
          <span class="sr-only">{{ t('lesson.language') }}</span>
          <select
            :value="currentLang"
            @change="changeLanguage($event.target.value)"
            class="athar-control w-auto cursor-pointer"
          >
            <option value="">{{ t('lesson.original') }}</option>
            <option v-for="l in lesson.available_languages" :key="l.code" :value="l.code">{{ l.name }}</option>
          </select>
        </label>
      </template>
    </PageHeader>
    <PageHeader v-else-if="loading" />

    <PageShell width="reading" :dir="contentDir">
      <AtharLoader v-if="loading" :label="t('lesson.opening')" />

      <!-- Error -->
      <div v-else-if="error" class="rounded-[14px] border border-danger/40 bg-danger-bg px-6 py-4 text-danger">
        {{ error }}
      </div>

      <template v-else-if="lesson">

        <div class="lesson-strip mb-8 h-24 overflow-hidden rounded-[14px]">
          <BrandCover
            :seed="lesson.subject_slug"
            :step="lessonCoverStep(lesson)"
            :icon="iconForCurriculum(lesson.subject_slug, lesson.subject_title)"
          />
        </div>

        <!-- The prerendered text is the signed-out preview: a signed-in learner waits for their own. -->
        <div data-guest class="space-y-8" :class="{ invisible: auth.isLoggedIn && !answered }">
        <p v-if="showSummary" :dir="contentDir" class="max-w-[70ch] leading-relaxed text-body">
          {{ stripSiteBrand(lesson.summary) }}
        </p>

        <!-- Enrollment gate (logged in, not enrolled) -->
        <div v-if="lesson.needs_enrollment">
          <div class="overflow-hidden rounded-[14px] border border-divider">
            <div class="bg-band px-6 py-8 text-center text-on-band sm:px-8">
              <div class="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-highlight text-on-highlight">
                <i class="pi pi-lock text-xl" aria-hidden="true" />
              </div>
              <h3 class="mb-1 text-2xl font-medium text-white">{{ t('lesson.enrollRequired') }}</h3>
              <p>{{ lesson.track_title }}</p>
            </div>
            <div class="bg-card px-6 py-7 text-center sm:px-8">
              <p class="mx-auto mb-6 max-w-sm">{{ t('lesson.enrollRequiredDesc') }}</p>
              <p v-if="enrollError" role="alert" class="mb-4 text-danger">{{ enrollError }}</p>
              <button
                :disabled="progress.enrolling || enrolling"
                @click="handleEnroll"
                class="athar-btn-main"
              >
                <i v-if="!progress.enrolling && !enrolling" class="pi pi-plus text-sm" aria-hidden="true" />
                {{ (progress.enrolling || enrolling) ? t('lesson.enrolling') : (enrollError ? t('lesson.retry') : t('lesson.enrollBtn')) }}
              </button>
            </div>
          </div>
        </div>

        <!-- Content blocks -->
        <BlockRenderer
          v-else
          :key="lesson.slug"
          :blocks="lesson.content_blocks"
          :dir="contentDir"
          :lesson-slug="lesson.slug"
          :lesson-title="lesson.title"
          :track-slug="lesson.track_slug"
          :quiz="quiz"
          :can-answer="canAnswerQuiz"
          @quiz-answer="onQuizAnswer"
        />

        <LessonTranscript
          v-if="lesson.transcript?.text"
          :transcript="lesson.transcript"
          :title="lesson.title"
          :subject="lesson.subject_title"
          :summary="lesson.summary"
          :audio-url="lessonAudioUrl"
          @seek="onTranscriptSeek"
        />

        <!-- 25% gate (unauthenticated) -->
        <div v-if="lesson.is_truncated" class="relative">
          <div class="overflow-hidden rounded-[14px] border border-divider">
            <div class="bg-band px-6 py-6 text-center text-on-band sm:px-8">
              <p class="mb-1">{{ t('lesson.previewNote') }}</p>
              <h3 class="text-2xl font-medium text-white">{{ t('lesson.continueReading') }}</h3>
            </div>
            <div class="bg-card px-6 py-6 text-center sm:px-8">
              <p class="mb-6">{{ t('lesson.gateDesc') }}</p>
              <div class="flex flex-col justify-center gap-3 sm:flex-row">
                <RouterLink
                  :to="{ name: 'register', query: { redirect: $route.fullPath } }"
                  class="athar-btn-main"
                >
                  {{ t('lesson.createAccount') }}
                </RouterLink>
                <RouterLink
                  :to="{ name: 'login', query: { redirect: $route.fullPath } }"
                  class="athar-btn-secondary"
                >
                  {{ t('lesson.logIn') }}
                </RouterLink>
              </div>
            </div>
          </div>
        </div>

        <!-- Mark complete (enrolled, full content) -->
        <div v-else-if="auth.isLoggedIn && !lesson.needs_enrollment" class="flex flex-col items-center gap-3">
          <template v-if="!progress.isCompleted(lesson.slug)">
            <button
              :disabled="progress.marking"
              :aria-busy="progress.marking ? 'true' : undefined"
              @click="handleMarkComplete"
              class="athar-btn-main"
            >
              <i v-if="!progress.marking" class="pi pi-check text-sm" aria-hidden="true" />
              {{ progress.marking ? t('lesson.saving') : (completeError ? t('lesson.retry') : t('lesson.markComplete')) }}
            </button>
            <p v-if="completeError" role="alert" class="text-danger">{{ completeError }}</p>
          </template>
          <template v-else>
            <button
              :disabled="progress.unmarking"
              @click="handleUndoComplete"
              class="inline-flex items-center justify-center min-h-11 px-3 text-body underline underline-offset-4 hover:text-heading disabled:opacity-60 transition-colors"
            >
              {{ progress.unmarking ? t('lesson.saving') : t('lesson.undoComplete') }}
            </button>
            <p v-if="undoError" role="alert" class="text-danger">{{ undoError }}</p>
          </template>
        </div>

        <!-- End of subject: next subject, dashboard -->
        <section
          v-if="endOfSubject"
          class="athar-card"
          aria-labelledby="end-of-subject-title"
        >
          <h2 id="end-of-subject-title" class="mb-1 text-xl font-medium text-heading">{{ t('lesson.endOfSubjectTitle') }}</h2>
          <p class="mb-4">{{ t('lesson.endOfSubjectDesc') }}</p>
          <div class="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <RouterLink
              v-if="nextSubject"
              :to="{ name: 'subject', params: { trackSlug: lesson.track_slug, subjectSlug: nextSubject.slug } }"
              class="athar-btn-secondary !whitespace-normal py-2 text-center"
            >
              {{ t('lesson.nextSubject') }}: {{ nextSubject.title }}
              <i class="pi pi-arrow-right text-xs icon-dir" aria-hidden="true" />
            </RouterLink>
            <RouterLink
              v-if="auth.isLoggedIn"
              to="/dashboard"
              class="athar-btn-secondary"
            >
              {{ t('lesson.goDashboard') }}
            </RouterLink>
          </div>
        </section>

        <!-- Prev / Next navigation -->
        <nav
          class="grid grid-cols-2 gap-4"
          :aria-label="t('lesson.lessonNav')"
        >
          <RouterLink
            v-if="lesson.prev_lesson"
            :to="{ name: 'lesson', params: { lessonSlug: lesson.prev_lesson.slug } }"
            class="athar-card group flex min-h-11 flex-col gap-2 transition-colors hover:border-field"
          >
            <span class="text-sm font-medium text-body flex items-center gap-1.5">
              <i class="pi pi-chevron-left text-xs icon-dir" aria-hidden="true" />
              {{ t('lesson.previous') }}
            </span>
            <span class="line-clamp-3 font-medium text-heading" dir="auto">
              {{ lesson.prev_lesson.title }}
            </span>
          </RouterLink>
          <div v-else />

          <RouterLink
            v-if="lesson.next_lesson"
            :to="{ name: 'lesson', params: { lessonSlug: lesson.next_lesson.slug } }"
            class="athar-card group flex min-h-11 flex-col gap-2 text-end transition-colors hover:border-field col-start-2"
          >
            <span class="text-sm font-medium text-body flex items-center gap-1.5 justify-end">
              {{ t('lesson.next') }}
              <i class="pi pi-chevron-right text-xs icon-dir" aria-hidden="true" />
            </span>
            <span class="line-clamp-3 font-medium text-heading" dir="auto">
              {{ lesson.next_lesson.title }}
            </span>
          </RouterLink>
        </nav>
        </div>

      </template>
    </PageShell>

    <!-- Track-completion feedback prompt -->
    <FeedbackForm
      :show="showFeedback"
      :track-slug="feedbackTrackSlug"
      :track-title="feedbackTrackTitle"
      @close="onFeedbackClose"
      @submitted="onFeedbackSubmitted"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, nextTick, onMounted, onServerPrefetch, onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { curriculumApi } from '@/api/curriculum'
import { progressApi } from '@/api/progress'
import BlockRenderer from '@/components/blocks/BlockRenderer.vue'
import LessonTranscript from './LessonTranscript.vue'
import { lessonSpeaker, summaryNamesSpeaker } from '@/components/blocks/speakerRepeat'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import BrandCover from '@/components/common/BrandCover.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { iconForCurriculum } from '../curriculum/curriculumIcons'
import { lessonCoverStep } from './lessonCover'
import FeedbackForm from '@/components/FeedbackForm.vue'
import { feedbackApi } from '@/api/feedback'
import { useBadgesStore } from '@/stores/badges'
import { useAuthStore } from '@/stores/auth'
import { useProgressStore } from '@/stores/progress'
import { useFeaturesStore } from '@/stores/features'
import { usePlayerStore } from '@/stores/player'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { stripSiteBrand } from '@/utils/stripSiteBrand'

const route = useRoute()
const auth = useAuthStore()
const progress = useProgressStore()
const features = useFeaturesStore()
const badges = useBadgesStore()
const ssr = useSsrDataStore()
const { t } = useI18n()

const ssrKey = `lesson:${route.params.lessonSlug}`
// Hydrate from the prerendered snapshot when present (matches the static HTML).
const lesson = ref(ssr.get(ssrKey))
const player = usePlayerStore()
const lessonAudioUrl = computed(() => {
  const blocks = lesson.value?.content_blocks || []
  const audio = blocks.find(b => b && b.type === 'audio' && b.body && b.body.url)
  return audio ? String(audio.body.url) : ''
})

function onTranscriptSeek(seconds) {
  const l = lesson.value
  if (!l || seconds == null) return
  const url = lessonAudioUrl.value
  if (!url) {
    const inlineAudio = document.querySelector('audio:not([aria-hidden="true"]):not(.hidden)')
    if (inlineAudio) {
      try { inlineAudio.currentTime = Number(seconds) || 0 } catch { /* metadata pending */ }
      inlineAudio.play?.().catch(() => {})
    }
    return
  }
  player.playAt({
    slug: l.slug,
    title: l.title,
    url,
    speaker: lessonSpeaker(l.content_blocks || [], l.title || ''),
    trackSlug: l.track_slug || '',
    subjectSlug: l.subject_slug || '',
    trackTitle: l.track_title || '',
    subjectTitle: l.subject_title || '',
  }, Number(seconds) || 0)
}

const loading = ref(lesson.value == null)
const answered = ref(false)
const error = ref('')

// Prerender (build time): fetch the public lesson so its content + SEO meta land
// in the static HTML, and stash it for the client to hydrate from.
onServerPrefetch(async () => {
  try {
    lesson.value = await curriculumApi.getLesson(route.params.lessonSlug)
    ssr.set(ssrKey, lesson.value)
  } catch {
    /* leave empty; client will surface the error */
  } finally {
    loading.value = false
  }
})
const readingProgress = ref(0)
const canScroll = ref(false)
const enrolling = ref(false)
const enrollError = ref('')
const completeError = ref('')
const undoError = ref('')
const nextSubject = ref(null)
// Quiz state comes from the server only: answers and pending/error flags by block order.
const quiz = reactive({ answers: {}, pending: {}, errors: {} })
// Bumped on every lesson load so a slow response for an earlier request is dropped.
let loadSeq = 0

useSeo(() => {
  const l = lesson.value
  if (!l) return {}
  const url = `${SEO_ORIGIN}/lesson/${l.slug}`
  const desc = stripSiteBrand(l.meta_description || l.summary)
  return {
    title: l.meta_title || l.title,
    description: desc,
    url,
    image: l.og_image || undefined,
    noindex: l.is_beta || undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      name: l.title,
      description: desc,
      url,
      learningResourceType: 'Lesson',
      timeRequired: l.estimated_minutes ? `PT${l.estimated_minutes}M` : undefined,
      isPartOf: l.subject_title
        ? {
            '@type': 'Course',
            name: l.subject_title,
            url: l.track_slug && l.subject_slug
              ? `${SEO_ORIGIN}/learn/${l.track_slug}/${l.subject_slug}`
              : undefined,
          }
        : undefined,
      provider: { '@type': 'Organization', name: 'Athar Al \'Ilm', url: SEO_ORIGIN },
    },
  }
})

// ── Language switcher ────────────────────────────────────────────────────
const currentLang = computed(() => lesson.value?.active_lang || '')
const activeLangObj = computed(() =>
  (lesson.value?.available_languages || []).find(l => l.code === currentLang.value) || null
)
const hasAudio = computed(() => !!lesson.value?.content_blocks?.some(b => b.type === 'audio'))
const contentDir = computed(() => (activeLangObj.value?.rtl ? 'rtl' : 'ltr'))

// A short summary that only names the lesson's speaker is already said elsewhere on the page.
const showSummary = computed(() => {
  const l = lesson.value
  if (!l || !stripSiteBrand(l.summary)) return false
  return !summaryNamesSpeaker(l.summary, lessonSpeaker(l.content_blocks, l.title))
})

async function changeLanguage(code) {
  if (code === currentLang.value) return
  // Persist the per-track preference for logged-in learners.
  if (auth.isLoggedIn && lesson.value?.track_slug) {
    try { await progress.setTrackLanguage(lesson.value.track_slug, code) } catch { /* non-blocking */ }
  }
  await loadLesson(route.params.lessonSlug, code)
}

const canAnswerQuiz = computed(() => auth.isLoggedIn && !!lesson.value && !lesson.value.needs_enrollment)

// End of subject: the next lesson is missing or lives in another subject.
const endOfSubject = computed(() => {
  const l = lesson.value
  if (!l || l.needs_enrollment || l.is_truncated) return false
  const next = l.next_lesson
  return !next || (!!next.subject_slug && next.subject_slug !== l.subject_slug)
})

function resetQuiz() {
  for (const bucket of [quiz.answers, quiz.pending, quiz.errors]) {
    for (const key of Object.keys(bucket)) delete bucket[key]
  }
}

async function onQuizAnswer({ blockOrder, selectedIndex }) {
  if (!canAnswerQuiz.value || quiz.pending[blockOrder]) return
  const slug = route.params.lessonSlug
  delete quiz.errors[blockOrder]
  quiz.pending[blockOrder] = true
  try {
    const res = await progressApi.saveQuizAnswer(slug, {
      block_order: blockOrder,
      selected_index: selectedIndex,
    })
    if (slug !== route.params.lessonSlug) return
    if (typeof res?.is_correct !== 'boolean') throw new Error('quiz answer not saved')
    quiz.answers[blockOrder] = {
      selected_index: selectedIndex,
      is_correct: res.is_correct,
      correct_index: res.correct_index,
    }
  } catch {
    if (slug === route.params.lessonSlug) quiz.errors[blockOrder] = true
  } finally {
    if (slug === route.params.lessonSlug) delete quiz.pending[blockOrder]
  }
}

async function loadQuizAnswers(seq) {
  const l = lesson.value
  if (!canAnswerQuiz.value || !l) return
  try {
    const rows = await progressApi.getQuizAnswers(l.slug)
    if (seq !== loadSeq) return
    for (const row of rows || []) {
      quiz.answers[row.block_order] = {
        selected_index: row.selected_index,
        is_correct: row.is_correct,
        correct_index: row.correct_index,
      }
    }
  } catch {
    /* non-blocking: the learner can still answer */
  }
}

async function loadSubjectNav(seq) {
  const l = lesson.value
  nextSubject.value = null
  if (!endOfSubject.value || !l?.track_slug) return
  try {
    const track = await curriculumApi.getTrack(l.track_slug)
    if (seq !== loadSeq) return
    const subjects = track.subjects || []
    const i = subjects.findIndex(s => s.slug === l.subject_slug)
    nextSubject.value = i >= 0 ? (subjects[i + 1] || null) : null
  } catch {
    nextSubject.value = null
  }
}

function updateReadingProgress() {
  const scrollTop = window.scrollY
  const docHeight = document.documentElement.scrollHeight - window.innerHeight
  canScroll.value = docHeight > 0
  readingProgress.value = canScroll.value ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0
}

async function loadLesson(slug, lang) {
  const seq = ++loadSeq
  // Only show the skeleton when there's nothing on screen yet — keeps the
  // prerendered content visible while a logged-in refetch upgrades it in place.
  if (!lesson.value) loading.value = true
  error.value = ''
  try {
    const next = await curriculumApi.getLesson(slug, lang)
    if (seq !== loadSeq) return
    lesson.value = next
    answered.value = true
    loading.value = false
    nextTick(updateReadingProgress)
    if (route.hash === '#transcript') {
      nextTick(() => document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
    loadSubjectNav(seq)
    if (auth.isLoggedIn) await progress.fetchProgress()
    if (seq !== loadSeq) return
    await loadQuizAnswers(seq)
  } catch (e) {
    if (seq !== loadSeq) return
    error.value = e.response?.status === 404 ? t('lesson.notFound') : t('lesson.loadError')
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

const showFeedback = ref(false)
const feedbackTrackSlug = ref('')
const feedbackTrackTitle = ref('')

async function handleMarkComplete() {
  completeError.value = ''
  try {
    await progress.markComplete(lesson.value.slug)
  } catch {
    completeError.value = t('lesson.markCompleteError')
    return
  }
  // Pull any freshly-earned badges (the global modal pops them with confetti).
  if (features.isEnabled('badges')) await badges.fetchUnseen()
  // Only prompt for feedback if no badge celebration is queued (avoid overlap).
  if (!badges.queue.length) maybePromptFeedback()
}

// After a completion, if it finished the whole track, prompt for feedback once.
async function maybePromptFeedback() {
  const slug = lesson.value?.track_slug
  if (!slug || !features.isEnabled('track_feedback')) return
  if (localStorage.getItem(`feedback_seen_${slug}`)) return
  // Invalidate any cached track progress so the percent is fresh.
  delete progress.trackProgressCache[slug]
  const tp = await progress.fetchTrackProgress(slug)
  if (!tp || tp.percent !== 100) return
  // Skip if the learner already submitted feedback for this track on the server.
  try {
    const mine = await feedbackApi.mySubmission(slug)
    if (mine?.submitted) { localStorage.setItem(`feedback_seen_${slug}`, '1'); return }
  } catch { /* non-blocking */ }
  feedbackTrackSlug.value = slug
  feedbackTrackTitle.value = lesson.value?.track_title || ''
  showFeedback.value = true
}

function markFeedbackSeen() {
  if (feedbackTrackSlug.value) localStorage.setItem(`feedback_seen_${feedbackTrackSlug.value}`, '1')
}
function onFeedbackClose() { markFeedbackSeen(); showFeedback.value = false }
function onFeedbackSubmitted() { markFeedbackSeen(); showFeedback.value = false }

async function handleUndoComplete() {
  undoError.value = ''
  try {
    await progress.uncompleteLesson(lesson.value.slug)
  } catch {
    undoError.value = t('lesson.undoError')
  }
}

async function handleEnroll() {
  if (enrolling.value) return
  enrolling.value = true
  enrollError.value = ''
  try {
    // No language argument: the store keeps the learner's saved track language.
    await progress.enrollTrack(lesson.value.track_slug)
  } catch {
    enrollError.value = t('lesson.enrollError')
    return
  } finally {
    enrolling.value = false
  }
  // Reload the lesson — backend will now return full content
  await loadLesson(route.params.lessonSlug)
}

watch(() => route.hash, (hash) => {
  if (hash === '#transcript') {
    nextTick(() => document.getElementById('transcript')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
})

watch(() => route.params.lessonSlug, (slug) => {
  if (!slug) return
  // Keep the chosen language across next/prev: prefer the saved track choice.
  const lang = (lesson.value?.track_slug && progress.getTrackLanguage(lesson.value.track_slug))
    || currentLang.value
  lesson.value = null
  loading.value = true
  error.value = ''
  enrollError.value = ''
  completeError.value = ''
  undoError.value = ''
  nextSubject.value = null
  resetQuiz()
  loadLesson(slug, lang)
})

onMounted(() => {
  // Public content is already prerendered/hydrated; refetch only when there's
  // nothing yet, or to personalize for a logged-in user (enrollment, progress,
  // full content beyond the public preview).
  if (!lesson.value || auth.isLoggedIn) {
    loadLesson(route.params.lessonSlug)
  }
  window.addEventListener('scroll', updateReadingProgress, { passive: true })
  window.addEventListener('resize', updateReadingProgress)
  updateReadingProgress()
})

onUnmounted(() => {
  window.removeEventListener('scroll', updateReadingProgress)
  window.removeEventListener('resize', updateReadingProgress)
})
</script>

<style scoped>
/* A wide, low strip: keep the pattern at its cover size. */
.lesson-strip :deep(.cover-pattern) { width: min(76%, 288px); }
</style>
