<template>
  <!-- Pattern: Dashboard / Overview -->
  <PageShell class="space-y-8" width="list">
    <AdminPageHeader title="Overview" description="Platform activity at a glance." />

    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

    <!-- Skeleton -->
    <div v-if="loading" class="space-y-4 animate-pulse">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div v-for="n in 4" :key="n" class="bg-gray-100 rounded-2xl h-24" />
      </div>
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="bg-gray-100 rounded-2xl h-72" />
        <div class="bg-gray-100 rounded-2xl h-72" />
      </div>
    </div>

    <template v-else-if="stats">
      <!-- Stat cards -->
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div class="athar-card">
          <p class="text-xs text-gray-400 mb-1">Total users</p>
          <p class="text-2xl font-semibold text-gray-900">{{ stats.total_users.toLocaleString() }}</p>
          <p class="text-xs text-gray-400 mt-1">{{ stats.verified_users.toLocaleString() }} verified</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-gray-400 mb-1">Active last 7 days</p>
          <p class="text-2xl font-semibold text-gray-900">{{ stats.active_users_7d.toLocaleString() }}</p>
          <p class="text-xs text-gray-400 mt-1">read a lesson</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-gray-400 mb-1">Lessons completed</p>
          <p class="text-2xl font-semibold text-gray-900">{{ stats.total_lessons_completed.toLocaleString() }}</p>
          <p class="text-xs text-gray-400 mt-1">{{ stats.published_lessons.toLocaleString() }} published lessons</p>
        </div>
        <div class="athar-card">
          <p class="text-xs text-gray-400 mb-1">Feedback average</p>
          <p class="text-2xl font-semibold text-gray-900">{{ stats.feedback_average || '—' }}<span v-if="stats.feedback_average" class="text-sm text-gray-400">/5</span></p>
          <p class="text-xs text-gray-400 mt-1">{{ stats.feedback_count.toLocaleString() }} responses</p>
        </div>
      </div>

      <!-- Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div class="athar-card">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-sm font-semibold text-gray-900">New signups</h2>
            <div class="flex rounded-lg border border-gray-200 overflow-hidden text-xs">
              <button
                v-for="d in [7, 30, 90]"
                :key="d"
                @click="days = d"
                class="px-3 min-h-11 min-w-[44px] transition-colors"
                :class="days === d ? 'bg-navy text-white font-semibold' : 'text-gray-500 hover:text-gray-700'"
              >
                {{ d }}d
              </button>
            </div>
          </div>
          <div class="relative h-56">
            <Line v-if="signupsHasData" :data="signupsData" :options="lineOptions" />
            <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-gray-500 text-center px-4">
              No signups in the last {{ days }} days yet.
            </p>
          </div>
        </div>

        <div class="athar-card">
          <h2 class="text-sm font-semibold text-gray-900 mb-4">Readers, last 7 days</h2>
          <div class="relative h-56">
            <Bar v-if="readersHasData" :data="readersData" :options="barOptions" />
            <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-gray-500 text-center px-4">
              No lessons read in the last 7 days yet.
            </p>
          </div>
        </div>
      </div>

      <!-- Top tracks -->
      <div class="athar-card">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-sm font-semibold text-gray-900">Top tracks by completions</h2>
          <RouterLink :to="{ name: 'admin-curriculum' }" class="text-xs font-semibold text-navy hover:text-[#4E6680]">
            Manage curriculum →
          </RouterLink>
        </div>
        <div v-if="stats.top_tracks.length === 0" class="text-sm text-gray-400 py-6 text-center">No completions yet.</div>
        <div v-else class="space-y-2">
          <div v-for="t in stats.top_tracks" :key="t.track_slug" class="flex items-center gap-3 text-sm">
            <span class="text-gray-700 flex-1 truncate">{{ t.track_slug }}</span>
            <span class="text-gray-400">{{ t.completions.toLocaleString() }}</span>
          </div>
        </div>
      </div>
    </template>
  </PageShell>
</template>

<script setup>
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

const stats = ref(null)
const loading = ref(true)
const error = ref('')
const days = ref(30)

const BRAND = '#061238'

const signupsHasData = computed(() => hasSeriesValues(stats.value?.signups_series))
const readersHasData = computed(() => hasSeriesValues(stats.value?.readers_series))

const signupsData = computed(() =>
  seriesChartData(stats.value?.signups_series, { label: 'Signups', color: BRAND, type: 'line' })
)

const readersData = computed(() =>
  seriesChartData(stats.value?.readers_series, { label: 'Readers', color: BRAND })
)

const lineOptions = chartOptions()
const barOptions = chartOptions()

async function load() {
  loading.value = true
  error.value = ''
  try {
    stats.value = await adminApi.getOverviewStats(days.value)
  } catch {
    error.value = 'Could not load dashboard stats. This account needs Analytics access.'
  } finally {
    loading.value = false
  }
}

watch(days, load)
onMounted(load)
</script>
