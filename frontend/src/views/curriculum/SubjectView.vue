<template>
  <!-- Pattern: Detail / Record (one subject, its lesson list) -->
  <PageShell width="detail">

    <!-- Loading -->
    <div v-if="loading" aria-hidden="true">
      <div class="mb-3 h-8 w-2/3 animate-pulse rounded-lg bg-gray-100" />
      <div class="mb-8 h-4 w-1/2 animate-pulse rounded bg-gray-100" />
      <div class="athar-card divide-y divide-gray-100 overflow-hidden p-0">
        <div v-for="n in 4" :key="n" class="h-16 animate-pulse bg-gray-50" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="rounded-xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
      {{ error }}
    </div>

    <template v-else-if="subject">
      <PageHeader :title="subject.title" :description="subject.description">
        <template v-if="speaker" #meta>
          <p class="mt-1 text-sm font-medium text-gray-700">{{ speaker }}</p>
        </template>
        <template #actions>
          <template v-if="totalLessons > 0">
            <RouterLink
              v-if="audioAccess === 'login'"
              :to="loginTo"
              class="athar-btn-primary"
            >
              <LogIn class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('subject.signInToListen') }}
            </RouterLink>
            <button
              v-else-if="audioAccess !== 'ok'"
              type="button"
              class="athar-btn-primary"
              :disabled="enrolling"
              @click="enroll"
            >
              <UserPlus class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ enrolling ? t('subject.enrolling') : t('subject.enrollToListen') }}
            </button>
            <button
              v-else-if="audioQueue.length"
              type="button"
              class="athar-btn-primary"
              @click="hasProgress ? resume() : playAll()"
            >
              <History v-if="hasProgress" class="w-4 h-4 shrink-0" aria-hidden="true" />
              <Play v-else class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ hasProgress ? t('subject.resume') : t('subject.playAll') }}
            </button>
          </template>
        </template>
      </PageHeader>

      <div class="space-y-8">
        <p v-if="enrollFailed" role="alert" class="text-sm text-red-700">{{ t('subject.enrollError') }}</p>

        <div v-if="auth.isLoggedIn && totalLessons > 0">
          <ProgressBar v-if="completedCount > 0" class="mb-2" :value="progressPercent" :label="progressLabel" />
          <p class="text-sm tabular-nums text-gray-600">{{ progressLabel }}</p>
        </div>

        <section>
          <h2 class="mb-3 text-base font-semibold text-gray-900">{{ t('subject.lessons') }}</h2>

          <p v-if="totalLessons === 0" class="text-sm text-gray-500">{{ t('subject.noLessons') }}</p>

          <div v-else class="athar-card divide-y divide-gray-100 overflow-hidden p-0">
          <div
            v-for="(lesson, idx) in subject.lessons"
            :key="lesson.id"
            class="flex items-center gap-2 pe-2 sm:pe-3"
          >
            <RouterLink
              :to="{ name: 'lesson', params: { lessonSlug: lesson.slug } }"
              class="group flex min-w-0 flex-1 items-center gap-2 py-3 pe-1 ps-2 hover:bg-gray-50 touch-manipulation sm:gap-3 sm:px-5"
            >
              <BrandCover
                variant="thumb"
                :seed="subject.slug"
                :step="lessonCoverStep(lesson, idx)"
                :label="isCompleted(lesson.slug) ? '' : idx + 1"
                :icon="Check"
              />

              <div class="min-w-0 flex-1">
                <p
                  class="font-medium leading-snug group-hover:text-brand"
                  :class="isCurrent(lesson) ? 'text-brand' : 'text-gray-900'"
                >
                  {{ lesson.title }}
                </p>
                <p v-if="rowSummary(lesson)" class="mt-0.5 line-clamp-1 text-sm text-gray-500">{{ rowSummary(lesson) }}</p>
                <p v-if="lesson.estimated_minutes" class="mt-0.5 text-sm tabular-nums text-gray-500 sm:hidden">
                  {{ lesson.estimated_minutes }} {{ t('subject.min') }}
                </p>
                <div v-if="listenedFor(lesson) > 0" class="mt-2 max-w-xs">
                  <ProgressBar :value="listenedFor(lesson)" :label="t('subject.listened', { percent: listenedFor(lesson) })" />
                </div>
              </div>

              <span v-if="lesson.estimated_minutes" class="hidden shrink-0 whitespace-nowrap text-sm tabular-nums text-gray-500 sm:inline">
                {{ lesson.estimated_minutes }} {{ t('subject.min') }}
              </span>
            </RouterLink>

            <button
              v-if="lesson.audio && audioAccess === 'ok'"
              type="button"
              class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border touch-manipulation"
              :class="isPlaying(lesson)
                ? 'border-brand bg-brand text-white'
                : 'border-brand/30 text-brand hover:bg-brand/5'"
              :aria-label="isPlaying(lesson) ? t('subject.pauseLesson', { title: lesson.title }) : t('subject.playLesson', { title: lesson.title })"
              @click="toggleLesson(lesson)"
            >
              <Pause v-if="isPlaying(lesson)" class="w-4 h-4 shrink-0" aria-hidden="true" />
              <Play v-else class="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
        </section>
      </div>
    </template>

  </PageShell>
</template>

<script setup>
import { ref, computed, watch, onMounted, onServerPrefetch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { Check, History, LogIn, Pause, Play, UserPlus } from '@lucide/vue'
import { curriculumApi } from '@/api/curriculum'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import BrandCover from '@/components/common/BrandCover.vue'
import { useAuthStore } from '@/stores/auth'
import { usePlayerStore } from '@/stores/player'
import { useProgressStore } from '@/stores/progress'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { stripSiteBrand } from '@/utils/stripSiteBrand'
import { loadLastLesson } from '@/utils/lessonAudio'
import { lessonCoverStep } from '../lessons/lessonCover'

const route = useRoute()
const { t } = useI18n()
const auth = useAuthStore()
const player = usePlayerStore()
const progress = useProgressStore()
const ssr = useSsrDataStore()

const ssrKey = `subject:${route.params.subjectSlug}`
const subject = ref(ssr.get(ssrKey))
const loading = ref(subject.value == null)
const error = ref('')
const enrolling = ref(false)
const enrollFailed = ref(false)
// Bumped on every load so a slow response for a previous subject is dropped.
let loadSeq = 0

// Prerender the public subject so its lesson list + SEO meta render statically.
onServerPrefetch(async () => {
  try {
    subject.value = await curriculumApi.getSubject(route.params.subjectSlug)
    ssr.set(ssrKey, subject.value)
  } catch {
    /* leave empty; client surfaces the error */
  } finally {
    loading.value = false
  }
})

useSeo(() => {
  const s = subject.value
  if (!s) return {}
  const url = `${SEO_ORIGIN}/learn/${s.track_slug}/${s.slug}`
  return {
    title: s.meta_title || s.title,
    description: s.meta_description || s.description,
    url,
    image: s.og_image || s.thumbnail_url || undefined,
    noindex: s.is_beta || undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: s.title,
      description: s.description,
      url,
      provider: { '@type': 'Organization', name: 'Athar Al \'Ilm', url: SEO_ORIGIN },
      isPartOf: s.track_title
        ? { '@type': 'Course', name: s.track_title, url: `${SEO_ORIGIN}/learn/${s.track_slug}` }
        : undefined,
    },
  }
})

const audioAccess = computed(() => subject.value?.audio_access || 'login')
const loginTo = computed(() => ({ name: 'login', query: { redirect: route.fullPath } }))

const totalLessons = computed(() => subject.value?.lessons?.length ?? 0)

const completedCount = computed(() => {
  if (!subject.value?.lessons) return 0
  return subject.value.lessons.filter(l => progress.isCompleted(l.slug)).length
})

const progressPercent = computed(() =>
  totalLessons.value > 0 ? (completedCount.value / totalLessons.value) * 100 : 0
)

const progressLabel = computed(() => t('subject.progressOf', { done: completedCount.value, total: totalLessons.value }))

// The summary is the same sentence on every lesson in most subjects: show it once above the list, or per row only when it differs.
const sharedSummary = computed(() => {
  const lessons = subject.value?.lessons || []
  const first = lessons.length ? stripSiteBrand(lessons[0].summary) : ''
  if (!first) return ''
  return lessons.every(l => stripSiteBrand(l.summary) === first) ? first : ''
})

function rowSummary(lesson) {
  if (sharedSummary.value) return ''
  return stripSiteBrand(lesson.summary)
}

// The speaker is said once on this page, in the header: from the lessons' audio, else from the shared summary ("… — Name.").
const speaker = computed(() => {
  const names = new Set((subject.value?.lessons || []).map(l => l.audio?.speaker).filter(Boolean))
  if (names.size > 1) return ''
  if (names.size === 1) return [...names][0]
  const shared = sharedSummary.value
  return shared.includes('—') ? shared.split('—').pop().replace(/\.$/, '').trim() : ''
})

// Every lesson in this subject that has audio, in order: the queue behind Play all, Resume and the rows.
const audioQueue = computed(() => {
  if (audioAccess.value !== 'ok') return []
  const s = subject.value
  return (s?.lessons || [])
    .filter(l => l.audio?.url)
    .map(l => ({
      slug: l.slug,
      title: l.title,
      url: l.audio.url,
      speaker: l.audio.speaker || '',
      trackSlug: s.track_slug,
      subjectSlug: s.slug,
    }))
})

const resumeIndex = computed(() => {
  void player.listenVersion
  const queue = audioQueue.value
  if (!queue.length) return -1
  const last = loadLastLesson()
  const saved = last ? queue.findIndex(item => item.slug === last.slug) : -1
  if (saved >= 0) return saved
  const open = queue.findIndex(item => !progress.isCompleted(item.slug))
  return open >= 0 ? open : 0
})

// Saved or partial listening turns the primary action into Resume; otherwise it is Play all.
const hasProgress = computed(() => {
  void player.listenVersion
  if (completedCount.value > 0) return true
  const last = loadLastLesson()
  if (last && audioQueue.value.some(item => item.slug === last.slug)) return true
  return (subject.value?.lessons || []).some(l => listenedFor(l) > 0 || isInProgress(l.slug))
})

function isCompleted(slug) {
  return auth.isLoggedIn && progress.isCompleted(slug)
}

function isInProgress(slug) {
  return auth.isLoggedIn
    && progress.continueLesson?.lesson_slug === slug
    && !progress.isCompleted(slug)
}

function isCurrent(lesson) {
  return !!lesson.audio?.url && player.current?.url === lesson.audio.url
}

function isPlaying(lesson) {
  return isCurrent(lesson) && player.playing
}

function listenedFor(lesson) {
  void player.listenVersion
  if (!lesson.audio?.url || !auth.isLoggedIn || isCompleted(lesson.slug)) return 0
  return player.progressFor(lesson.audio.url)
}

function startAt(index) {
  const item = audioQueue.value[index]
  if (!item) return
  if (player.current?.url === item.url) player.toggle()
  else player.playQueue(audioQueue.value, index)
}

function toggleLesson(lesson) {
  startAt(audioQueue.value.findIndex(item => item.slug === lesson.slug))
}

function playAll() {
  startAt(0)
}

function resume() {
  startAt(resumeIndex.value >= 0 ? resumeIndex.value : 0)
}

async function enroll() {
  if (enrolling.value || !subject.value) return
  const slug = subject.value.slug
  enrolling.value = true
  enrollFailed.value = false
  try {
    await progress.enrollTrack(subject.value.track_slug)
    const next = await curriculumApi.getSubject(slug)
    if (subject.value?.slug === slug) subject.value = next
  } catch {
    enrollFailed.value = true
  } finally {
    enrolling.value = false
  }
}

async function loadSubject(slug) {
  const seq = ++loadSeq
  error.value = ''
  enrollFailed.value = false
  try {
    // The prerendered copy is anonymous (no audio access), so signed-in visitors always refetch.
    if (!subject.value || subject.value.slug !== slug || auth.isLoggedIn) {
      const next = await curriculumApi.getSubject(slug)
      if (seq !== loadSeq) return
      subject.value = next
    }
    loading.value = false
    if (auth.isLoggedIn) await progress.fetchProgress()
  } catch (e) {
    if (seq !== loadSeq) return
    error.value = e.response?.status === 404 ? t('subject.notFound') : t('subject.loadError')
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

watch(() => [route.params.trackSlug, route.params.subjectSlug], ([, slug]) => {
  if (!slug) return
  subject.value = null
  loading.value = true
  loadSubject(slug)
})

onMounted(() => loadSubject(route.params.subjectSlug))
</script>
