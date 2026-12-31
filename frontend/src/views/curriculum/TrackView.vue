<template>
  <!-- Pattern: Detail / Record -->
  <PageShell width="detail">

    <!-- Loading -->
    <div v-if="loading" aria-hidden="true">
      <div class="mb-3 h-8 w-2/3 animate-pulse rounded-lg bg-gray-100" />
      <div class="mb-8 h-4 w-1/2 animate-pulse rounded bg-gray-100" />
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-40 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error" class="rounded-xl border border-red-200 bg-red-50 px-6 py-4 text-sm text-red-700">
      {{ error }}
    </div>

    <template v-else-if="track">
      <PageHeader :title="track.title" :description="stripSiteBrand(track.description)">
        <template v-if="track.languages?.length && features.isEnabled('ai_translation')" #meta>
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <span class="text-xs text-gray-500">{{ t('track.availableIn') }}</span>
            <TrackLanguages :languages="track.languages" :max="6" />
          </div>
        </template>

        <template #actions>
          <template v-if="auth.isLoggedIn">
            <button
              v-if="!progress.isEnrolled(track.slug)"
              type="button"
              :disabled="progress.enrolling"
              class="athar-btn-primary"
              @click="handleEnroll"
            >
              <Plus class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {{ progress.enrolling ? t('track.enrolling') : (enrollError ? t('track.retry') : t('track.enroll')) }}
            </button>
            <span v-else class="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand">
              <CircleCheck class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('track.enrolled') }}
            </span>
          </template>
          <RouterLink
            v-else
            :to="{ name: 'login', query: { redirect: $route.fullPath } }"
            class="athar-btn-primary"
          >
            {{ t('track.loginToEnroll') }}
          </RouterLink>
        </template>
      </PageHeader>

      <div class="space-y-8">
        <p v-if="enrollError" role="alert" class="text-sm text-red-700">{{ enrollError }}</p>

        <!-- Track progress (logged-in learners): one bar and one "n of N" line; text only at zero -->
        <div v-if="auth.isLoggedIn && trackTotal > 0" class="max-w-2xl">
          <ProgressBar
            v-if="trackCompleted > 0"
            class="mb-2"
            size="md"
            :value="trackPercent"
            :label="t('curriculum.progressLabel')"
          />
          <p class="text-sm tabular-nums text-gray-600">{{ trackProgressLabel }}</p>
        </div>

        <ResumeCard />

        <section>
          <h2 class="mb-3 text-base font-semibold text-gray-900">{{ t('track.subjects') }}</h2>

          <p v-if="track.subjects?.length === 0" class="text-sm text-gray-500">
            {{ t('track.noSubjects') }}
          </p>

          <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <RouterLink
              v-for="(subject, index) in track.subjects"
              :key="subject.id"
              :to="{ name: 'subject', params: { trackSlug: $route.params.trackSlug, subjectSlug: subject.slug } }"
              class="athar-card group flex h-full flex-col transition-colors hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              :class="subjectState(subject.slug) === 'completed' ? 'border-brand/30' : ''"
            >
              <div class="flex items-start gap-3">
                <BrandCover
                  variant="thumb"
                  :seed="track.slug"
                  :step="index"
                  :icon="iconForCurriculum(subject.slug, subject.title)"
                />
                <div class="min-w-0 flex-1">
                  <h3 class="font-semibold text-gray-900 group-hover:text-brand transition-colors line-clamp-2">
                    {{ subject.title }}
                  </h3>
                  <p v-if="subject.description" class="mt-1 text-sm text-gray-500 line-clamp-2">{{ subject.description }}</p>
                </div>
              </div>

              <div class="mt-auto pt-4">
                <ProgressBar
                  v-if="auth.isLoggedIn && subjectCompleted(subject.slug) > 0"
                  class="mb-2"
                  :value="subjectPercent(subject.slug)"
                  :label="t('curriculum.progressLabel')"
                />
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="min-w-0 truncate tabular-nums text-gray-600">{{ subjectCountLabel(subject) }}</span>
                  <span class="inline-flex shrink-0 items-center gap-1.5 font-semibold text-brand">
                    {{ t(auth.isLoggedIn ? STATE_META[subjectState(subject.slug)].action : 'curriculum.actionStart') }}
                    <ArrowRight class="w-3.5 h-3.5 shrink-0 icon-dir" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </RouterLink>
          </div>
        </section>
      </div>
    </template>

    <!-- Language choice on enroll -->
    <EnrollLanguageModal
      v-if="showEnrollModal"
      :track-title="track?.title || ''"
      :languages="languages"
      :enrolling="progress.enrolling"
      @confirm="confirmEnroll"
      @cancel="showEnrollModal = false"
    />

  </PageShell>
</template>

<script setup>
import { ref, computed, watch, onMounted, onServerPrefetch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ArrowRight, CircleCheck, Plus } from '@lucide/vue'
import { curriculumApi } from '@/api/curriculum'
import { useAuthStore } from '@/stores/auth'
import { useProgressStore } from '@/stores/progress'
import { useFeaturesStore } from '@/stores/features'
import EnrollLanguageModal from '@/components/EnrollLanguageModal.vue'
import TrackLanguages from '@/components/TrackLanguages.vue'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import BrandCover from '@/components/common/BrandCover.vue'
import ResumeCard from '@/components/audio/ResumeCard.vue'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { stripSiteBrand } from '@/utils/stripSiteBrand'
import { iconForCurriculum } from './curriculumIcons'

const route = useRoute()
const auth = useAuthStore()
const progress = useProgressStore()
const features = useFeaturesStore()
const ssr = useSsrDataStore()
const { t } = useI18n()

const ssrKey = `track:${route.params.trackSlug}`
const track = ref(ssr.get(ssrKey))
const loading = ref(track.value == null)
const error = ref('')
const trackProgressData = ref(null)
const enrollError = ref('')
// Bumped on every load so a slow response for a previous track is dropped.
let loadSeq = 0

const showEnrollModal = ref(false)
const languages = ref([])
const languagesLoaded = ref(false)

const STATE_META = {
  completed:     { action: 'curriculum.actionReview' },
  'in-progress': { action: 'curriculum.actionContinue' },
  'not-started': { action: 'curriculum.actionStart' },
}

const trackPercent = computed(() => trackProgressData.value?.percent ?? 0)
const trackCompleted = computed(() => trackProgressData.value?.completed_lessons ?? 0)
const trackTotal = computed(() => trackProgressData.value?.total_lessons ?? 0)
const trackProgressLabel = computed(() => t('subject.progressOf', { done: trackCompleted.value, total: trackTotal.value }))

// Prerender the public track so its subjects + SEO meta land in the static HTML.
onServerPrefetch(async () => {
  try {
    track.value = await curriculumApi.getTrack(route.params.trackSlug)
    ssr.set(ssrKey, track.value)
  } catch {
    /* leave empty; client surfaces the error */
  } finally {
    loading.value = false
  }
})

useSeo(() => {
  const tr = track.value
  if (!tr) return {}
  const url = `${SEO_ORIGIN}/learn/${tr.slug}`
  return {
    title: tr.meta_title || tr.title,
    description: stripSiteBrand(tr.meta_description || tr.description),
    url,
    image: tr.og_image || tr.thumbnail_url || undefined,
    // Beta tracks are already excluded from the sitemap/prerender, but this
    // is a cheap extra guard in case a tester's link ever gets crawled directly.
    noindex: tr.is_beta || undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: tr.title,
      description: stripSiteBrand(tr.description),
      url,
      provider: { '@type': 'Organization', name: 'Athar Al \'Ilm', url: SEO_ORIGIN },
    },
  }
})

function subjectData(slug) {
  return trackProgressData.value?.subjects?.find(s => s.subject_slug === slug) ?? null
}

function subjectPercent(slug) {
  return subjectData(slug)?.percent ?? 0
}

function subjectCompleted(slug) {
  return subjectData(slug)?.completed_lessons ?? 0
}

function subjectCountLabel(subject) {
  const total = subjectData(subject.slug)?.total_lessons ?? 0
  return auth.isLoggedIn && total > 0 ? t('subject.progressOf', { done: subjectCompleted(subject.slug), total }) : ''
}

function subjectState(slug) {
  const d = subjectData(slug)
  if (d && d.total_lessons > 0 && d.percent === 100) return 'completed'
  if (d && d.completed_lessons > 0) return 'in-progress'
  return 'not-started'
}

async function handleEnroll() {
  enrollError.value = ''
  // Offer a language choice when translations are available; otherwise enroll directly.
  if (features.isEnabled('ai_translation') && !languagesLoaded.value) {
    try { languages.value = await curriculumApi.getLanguages() } catch { languages.value = [] }
    languagesLoaded.value = true
  }
  if (features.isEnabled('ai_translation') && languages.value.length) {
    showEnrollModal.value = true
  } else {
    await enrollWith()
  }
}

// An undefined language keeps the learner's saved track language (see the progress store).
async function enrollWith(language) {
  try {
    await progress.enrollTrack(track.value.slug, language)
  } catch {
    enrollError.value = t('track.enrollError')
  }
}

async function confirmEnroll(language) {
  await enrollWith(language)
  showEnrollModal.value = false
}

async function loadTrack(slug) {
  const seq = ++loadSeq
  error.value = ''
  try {
    // Keep the prerendered/hydrated track; only fetch if we have nothing for this slug.
    if (!track.value || track.value.slug !== slug) {
      const next = await curriculumApi.getTrack(slug)
      if (seq !== loadSeq) return
      track.value = next
    }
    loading.value = false
    if (auth.isLoggedIn) {
      await progress.fetchProgress()
      if (seq !== loadSeq) return
      // Always fetch fresh — don't serve a stale cached 0% result
      delete progress.trackProgressCache[slug]
      const data = await progress.fetchTrackProgress(slug)
      if (seq !== loadSeq) return
      trackProgressData.value = data
    }
  } catch (e) {
    if (seq !== loadSeq) return
    error.value = e.response?.status === 404 ? t('track.notFound') : t('track.loadError')
  } finally {
    if (seq === loadSeq) loading.value = false
  }
}

watch(() => route.params.trackSlug, (slug) => {
  if (!slug) return
  track.value = null
  trackProgressData.value = null
  showEnrollModal.value = false
  enrollError.value = ''
  loading.value = true
  loadTrack(slug)
})

onMounted(() => loadTrack(route.params.trackSlug))
</script>
