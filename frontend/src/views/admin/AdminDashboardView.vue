<template>
  <!-- Pattern: Dashboard / Overview -->
  <PageShell class="space-y-8" width="list">
    <AdminPageHeader :title="t('admin.dashboard.title')" :description="t('admin.dashboard.description')" />

    <div v-if="error" role="alert" class="rounded-[14px] border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{{ error }}</div>

    <!-- Skeleton -->
    <div v-if="loading" class="space-y-4 animate-pulse">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="n in 4" :key="n" class="bg-panel rounded-[14px] h-24" />
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="bg-panel rounded-[14px] h-72" />
        <div class="bg-panel rounded-[14px] h-72" />
      </div>
    </div>

    <template v-else-if="stats">
      <!-- Stat cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="athar-card">
          <p class="text-xs text-quiet mb-1">{{ t('admin.dashboard.totalUsers') }}</p>
          <p class="text-2xl font-semibold text-heading">{{ stats.total_users.toLocaleString(locale) }}</p>
          <p class="text-xs text-quiet mt-1">{{ t('admin.dashboard.verified', { n: stats.verified_users.toLocaleString(locale) }) }}</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-quiet mb-1">{{ t('admin.dashboard.active7d') }}</p>
          <p class="text-2xl font-semibold text-heading">{{ stats.active_users_7d.toLocaleString(locale) }}</p>
          <p class="text-xs text-quiet mt-1">{{ t('admin.dashboard.readALesson') }}</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-quiet mb-1">{{ t('admin.dashboard.lessonsCompleted') }}</p>
          <p class="text-2xl font-semibold text-heading">{{ stats.total_lessons_completed.toLocaleString(locale) }}</p>
          <p class="text-xs text-quiet mt-1">{{ t('admin.dashboard.publishedLessons', { n: stats.published_lessons.toLocaleString(locale) }) }}</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-quiet mb-1">{{ t('admin.dashboard.feedbackAverage') }}</p>
          <p class="text-2xl font-semibold text-heading">{{ stats.feedback_average || '—' }}<span v-if="stats.feedback_average" class="text-sm text-quiet">/5</span></p>
          <p class="text-xs text-quiet mt-1">{{ t('admin.dashboard.responses', { n: stats.feedback_count.toLocaleString(locale) }) }}</p>
        </div>
      </div>

      <!-- Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="athar-card">
          <div class="flex items-center justify-between mb-3">
            <h2 class="text-sm font-semibold text-heading">{{ t('admin.dashboard.newSignups') }}</h2>
            <div class="flex rounded-lg border border-divider overflow-hidden text-xs">
              <button
                v-for="d in [7, 30, 90]"
                :key="d"
                @click="days = d"
                class="px-3 min-h-11 min-w-[44px] transition-colors"
                :class="days === d ? 'bg-navy text-white font-semibold' : 'text-quiet hover:text-body'"
              >
                {{ t('admin.dashboard.daysShort', { n: d }) }}
              </button>
            </div>
          </div>
          <div class="relative h-56">
            <Line v-if="signupsHasData" :aria-label="t('admin.dashboard.signupsPerDay')" :data="signupsData" :options="lineOptions" />
            <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-quiet text-center px-4">
              {{ t('admin.dashboard.noSignups', { n: days }) }}
            </p>
          </div>
        </div>

        <div class="athar-card">
          <h2 class="text-sm font-semibold text-heading mb-3">{{ t('admin.dashboard.readersWeek') }}</h2>
          <div class="relative h-56">
            <Bar v-if="readersHasData" :aria-label="t('admin.dashboard.readersPerDay')" :data="readersData" :options="barOptions" />
            <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-quiet text-center px-4">
              {{ t('admin.dashboard.noReaders') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Top tracks -->
      <div class="athar-card">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-semibold text-heading">{{ t('admin.dashboard.topTracks') }}</h2>
          <RouterLink :to="{ name: 'admin-curriculum' }" class="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-navy hover:text-link-hover">
            {{ t('admin.dashboard.manageCurriculum') }} <span class="icon-dir inline-block" aria-hidden="true">→</span>
          </RouterLink>
        </div>
        <div v-if="stats.top_tracks.length === 0" class="text-sm text-quiet py-6 text-center">{{ t('admin.dashboard.noCompletions') }}</div>
        <div v-else class="space-y-2">
          <div v-for="row in stats.top_tracks" :key="row.track_slug" class="flex items-center gap-3 text-sm">
            <span class="text-body flex-1 truncate">{{ row.track_slug }}</span>
            <span class="text-quiet">{{ row.completions.toLocaleString(locale) }}</span>
          </div>
        </div>
      </div>
    </template>
  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { Line, Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, BarElement, Tooltip, Filler,
} from 'chart.js'
import { adminApi } from '@/api/admin'
import { seriesChartData, hasSeriesValues, chartOptions } from '@/utils/chartData'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Tooltip, Filler)

const { t, locale } = useI18n()

const stats = ref(null)
const loading = ref(true)
const error = ref('')
const days = ref(30)

const BRAND = '#061238'

const signupsHasData = computed(() => hasSeriesValues(stats.value?.signups_series))
const readersHasData = computed(() => hasSeriesValues(stats.value?.readers_series))

const signupsData = computed(() =>
  seriesChartData(stats.value?.signups_series, { label: t('admin.dashboard.signups'), color: BRAND, type: 'line' })
)

const readersData = computed(() =>
  seriesChartData(stats.value?.readers_series, { label: t('admin.dashboard.readers'), color: BRAND })
)

const lineOptions = chartOptions()
const barOptions = chartOptions()

async function load() {
  loading.value = true
  error.value = ''
  try {
    stats.value = await adminApi.getOverviewStats(days.value)
  } catch {
    error.value = t('admin.dashboard.loadError')
  } finally {
    loading.value = false
  }
}

watch(days, load)
onMounted(load)
</script>
