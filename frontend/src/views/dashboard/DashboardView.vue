<template>
  <!-- Pattern: Dashboard / Overview -->
  <PageShell>
    <PageHeader :title="heading" :description="t('dashboard.subtitle')" />

    <!-- Loading skeleton -->
    <div v-if="loading" class="space-y-8 animate-pulse" aria-busy="true">
      <div class="h-28 rounded-2xl bg-panel" />
      <div class="h-20 rounded-2xl bg-panel" />
      <div class="h-56 rounded-2xl bg-panel" />
    </div>

    <div v-else class="space-y-8">

      <!-- Continue: one block. Saved audio wins, otherwise the next lesson. -->
      <ResumeCard v-if="hasAudio" />

      <section
        v-else-if="progress.continueLesson"
        class="athar-card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
        aria-labelledby="continue-title"
      >
        <div class="min-w-0">
          <p id="continue-title" class="text-sm font-semibold text-heading">{{ t('dashboard.continueLearning') }}</p>
          <p class="mt-1 text-sm text-body">{{ progress.continueLesson.subject_title }}</p>
          <p class="text-base font-semibold leading-snug text-heading">{{ progress.continueLesson.lesson_title }}</p>
        </div>
        <RouterLink
          :to="{ name: 'lesson', params: { lessonSlug: progress.continueLesson.lesson_slug } }"
          class="athar-btn-primary w-full sm:w-auto sm:shrink-0"
        >
          {{ t('dashboard.resume') }}
          <i class="pi pi-arrow-right text-xs icon-dir" aria-hidden="true" />
        </RouterLink>
      </section>

      <!-- Figures: three, once each -->
      <dl class="grid grid-cols-3 divide-x divide-divider rounded-2xl border border-divider bg-card">
        <div class="min-w-0 p-4 sm:p-5">
          <dt class="text-sm text-body">{{ t('dashboard.lessonsCompleted') }}</dt>
          <dd class="mt-1 text-2xl font-semibold tabular-nums text-heading">{{ progress.totalCompleted }}</dd>
        </div>
        <div class="min-w-0 p-4 sm:p-5">
          <dt class="text-sm text-body">{{ t('dashboard.tracksEnrolled') }}</dt>
          <dd class="mt-1 text-2xl font-semibold tabular-nums text-heading">{{ enrolledCount }}</dd>
        </div>
        <div class="min-w-0 p-4 sm:p-5">
          <dt class="text-sm text-body">{{ t('dashboard.dayStreak') }}</dt>
          <dd class="mt-1 text-2xl font-semibold tabular-nums text-heading">{{ progress.currentStreak }}</dd>
          <dd class="mt-1 text-xs" :class="streakTextClass">{{ streakSubtext }}</dd>
        </div>
      </dl>

      <!-- Tracks: one row each; subjects are reached by opening the track -->
      <section v-if="enrolledCount > 0" aria-labelledby="tracks-title">
        <h2 id="tracks-title" class="mb-3 text-base font-semibold text-heading">{{ t('dashboard.yourTracks') }}</h2>

        <ul class="divide-y divide-divider rounded-2xl border border-divider bg-card">
          <li v-for="slug in progress.enrolledTracks" :key="slug" class="flex items-start gap-3 p-4 sm:p-5">
            <BrandCover
              variant="thumb"
              :seed="slug"
              :icon="iconForCurriculum(slug, trackStats[slug]?.track_title ?? '')"
            />
            <div class="min-w-0 flex-1">
              <template v-if="trackStats[slug]">
                <RouterLink
                  :to="{ name: 'track', params: { trackSlug: slug } }"
                  class="font-semibold text-heading hover:text-heading transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus rounded"
                >
                  {{ trackStats[slug].track_title }}
                </RouterLink>
                <ProgressBar
                  v-if="trackStats[slug].completed_lessons > 0"
                  class="mt-2"
                  size="md"
                  :value="trackStats[slug].percent"
                  :label="trackStats[slug].track_title"
                />
                <p class="mt-2 text-sm tabular-nums text-body">
                  {{ t('dashboard.lessonsProgress', { completed: trackStats[slug].completed_lessons, total: trackStats[slug].total_lessons }) }}
                </p>
              </template>

              <p v-else-if="trackStats[slug] === null" class="text-sm text-body">
                {{ t('dashboard.trackProgressError') }}
              </p>

              <div v-else class="animate-pulse space-y-3" aria-busy="true">
                <div class="h-4 w-1/2 rounded bg-panel" />
                <div class="h-2.5 rounded-full bg-panel" />
              </div>
            </div>
          </li>
        </ul>
      </section>

      <!-- No enrollment yet -->
      <EmptyState
        v-else
        :title="t('dashboard.emptyTitle')"
        :description="t('dashboard.emptyDesc')"
      >
        <template #action>
          <RouterLink to="/learn" class="athar-btn-primary">
            {{ t('dashboard.browseCurriculum') }}
          </RouterLink>
        </template>
      </EmptyState>

      <section
        v-if="features.isEnabled('badges') && badges.earned.length"
        class="athar-card"
        aria-labelledby="badges-title"
      >
        <h2 id="badges-title" class="mb-3 text-base font-semibold text-heading">{{ t('badges.earned') }}</h2>
        <ul class="grid grid-cols-4 gap-4 sm:grid-cols-6">
          <li v-for="b in badges.earned" :key="b.id" :title="b.name" class="flex min-w-0 flex-col items-center gap-1">
            <div class="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-panel">
              <img v-if="b.icon_url" :src="b.icon_url" :alt="b.name" class="h-full w-full object-cover" />
              <i v-else class="pi pi-trophy text-warn" aria-hidden="true" />
            </div>
            <span class="line-clamp-2 text-center text-xs leading-tight text-body">{{ b.name }}</span>
          </li>
        </ul>
      </section>

    </div>
  </PageShell>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useProgressStore } from '@/stores/progress'
import { usePlayerStore } from '@/stores/player'
import { useFeaturesStore } from '@/stores/features'
import { useBadgesStore } from '@/stores/badges'
import { loadLastLesson } from '@/utils/lessonAudio'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ResumeCard from '@/components/audio/ResumeCard.vue'
import BrandCover from '@/components/common/BrandCover.vue'
import { iconForCurriculum } from '../curriculum/curriculumIcons'

const auth = useAuthStore()
const progress = useProgressStore()
const player = usePlayerStore()
const features = useFeaturesStore()
const badges = useBadgesStore()
const { t } = useI18n()

const loading = ref(true)
// Per track: undefined = still loading, null = failed, object = loaded.
const trackStats = ref({})

const heading = computed(() => (
  auth.user?.full_name ? t('dashboard.welcomeName', { name: auth.user.full_name }) : t('dashboard.welcome')
))

const enrolledCount = computed(() => progress.enrolledTracks.length)

const hasAudio = computed(() => {
  void player.listenVersion
  return !!loadLastLesson()
})

// Parse "YYYY-MM-DD" as local midnight (not UTC) to avoid timezone off-by-one
function parseLocalDate(str) {
  const [y, m, d] = str.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function localToday() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  return d
}

function dayDiff(dateStr) {
  if (!dateStr) return null
  return Math.round((localToday() - parseLocalDate(dateStr)) / 86400000)
}

// At risk = last activity was yesterday and user hasn't studied today yet
const streakAtRisk = computed(() => {
  if (!progress.lastActivity || progress.currentStreak === 0) return false
  return dayDiff(progress.lastActivity) === 1
})

const streakTextClass = computed(() => {
  if (progress.currentStreak === 0) return 'text-heading'
  if (streakAtRisk.value) return 'text-warn'
  return 'text-heading'
})

const streakSubtext = computed(() => {
  if (progress.currentStreak === 0) return t('dashboard.startStreak')
  if (streakAtRisk.value) return t('dashboard.streakAtRisk')
  return t('dashboard.streakActive')
})

async function loadTrackStats() {
  await Promise.all(
    progress.enrolledTracks.map(async (slug) => {
      trackStats.value[slug] = (await progress.fetchTrackProgress(slug)) ?? null
    })
  )
}

onMounted(async () => {
  // Figures must reflect the latest completions, so bypass both caches.
  progress.loaded = false
  progress.trackProgressCache = {}
  trackStats.value = {}
  await progress.fetchProgress()
  await loadTrackStats()
  if (features.isEnabled('badges')) badges.fetchEarned(true)
  loading.value = false
})
</script>
