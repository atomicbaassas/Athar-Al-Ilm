<template>
  <!-- Pattern: Analytics / Reporting -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.analytics.title')" :description="t('admin.analytics.description')">
      <template #actions>
        <label class="sr-only" for="analytics-lesson">{{ t('admin.common.lesson') }}</label>
        <select
          id="analytics-lesson"
          :value="selectedLesson ?? ''"
          :disabled="loading || stats.length === 0"
          class="athar-control w-auto max-w-full"
          @change="pickLesson($event.target.value)"
        >
          <option value="">{{ t('admin.analytics.allLessons') }}</option>
          <option v-for="row in stats" :key="row.lesson_slug" :value="row.lesson_slug">{{ row.lesson_slug }}</option>
        </select>
      </template>
    </AdminPageHeader>

    <!-- Loading -->
    <div v-if="loading" class="space-y-3 animate-pulse">
      <div v-for="n in 5" :key="n" class="bg-panel rounded-[14px] h-14" />
    </div>

    <!-- Error -->
    <div v-else-if="error" role="alert" class="rounded-[14px] border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">
      {{ error }}
    </div>

    <template v-else>

      <!-- Summary table -->
      <section v-if="!selectedLesson">
        <div class="mb-3">
          <h2 class="font-semibold text-heading">{{ t('admin.analytics.lessonCompletions') }}</h2>
          <p class="text-xs text-quiet mt-0.5">{{ t('admin.analytics.clickHint') }}</p>
        </div>

        <div class="overflow-hidden rounded-[14px] border border-divider bg-card">
        <div v-if="stats.length === 0" class="px-5 py-10 text-center text-quiet text-sm">
          {{ t('admin.analytics.noData') }}
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
              <th class="px-5 py-3 text-start font-medium">{{ t('admin.common.lesson') }}</th>
              <th class="px-5 py-3 text-end font-medium">{{ t('admin.analytics.completions') }}</th>
              <th class="px-5 py-3 text-end font-medium w-10"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in stats"
              :key="row.lesson_slug"
              @click="loadDetail(row.lesson_slug)"
              class="border-b border-divider last:border-0 hover:bg-page cursor-pointer transition-colors"
            >
              <td class="px-5 py-3 font-medium text-heading font-mono text-xs">
                <button type="button" class="-my-3 min-h-11 text-start" @click.stop="loadDetail(row.lesson_slug)">{{ row.lesson_slug }}</button>
              </td>
              <td class="px-5 py-3 text-end">
                <span class="inline-flex items-center justify-center bg-navy/10 text-navy text-xs font-semibold rounded-full px-2.5 py-0.5 min-w-[2rem]">
                  {{ row.completion_count }}
                </span>
              </td>
              <td class="px-5 py-3 text-end text-quiet hover:text-navy transition-colors">
                <svg class="w-4 h-4 inline icon-dir" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                </svg>
              </td>
            </tr>
          </tbody>
          </table>
        </div>
        </div>
      </section>

      <!-- Lesson detail: quiz breakdown -->
      <template v-else>
        <!-- Detail loading -->
        <div v-if="detailLoading" class="space-y-3 animate-pulse">
          <div class="bg-panel rounded-[14px] h-20" />
          <div class="bg-panel rounded-[14px] h-40" />
        </div>

        <template v-else-if="detail">
          <!-- Completion summary -->
          <div class="athar-card">
            <p class="text-xs text-quiet uppercase tracking-wider mb-1">{{ t('admin.common.lesson') }}</p>
            <p class="font-semibold text-heading font-mono text-sm mb-3">{{ detail.lesson_slug }}</p>
            <div class="flex items-center gap-2">
              <span class="text-3xl font-semibold text-navy">{{ detail.completion_count }}</span>
              <span class="text-quiet text-sm">{{ t('admin.analytics.usersCompleted') }}</span>
            </div>
          </div>

          <!-- Quiz blocks -->
          <div v-if="Object.keys(detail.quiz_stats).length === 0" class="text-center py-10 text-quiet text-sm rounded-[14px] border border-divider bg-card">
            {{ t('admin.analytics.noAttempts') }}
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="(quiz, blockOrder) in detail.quiz_stats"
              :key="blockOrder"
              class="overflow-hidden rounded-[14px] border border-divider bg-card"
            >
              <!-- Quiz header -->
              <div class="bg-page px-5 py-4 border-b border-divider">
                <p class="text-xs font-semibold uppercase tracking-widest text-quiet mb-1">
                  {{ t('admin.analytics.quizBlock', { n: blockOrder }) }}
                </p>
                <p class="font-semibold text-heading text-sm">{{ quiz.question || '—' }}</p>
                <div class="flex items-center gap-4 mt-2 text-xs text-quiet">
                  <span>{{ t('admin.analytics.attempts', quiz.total_attempts) }}</span>
                  <span class="text-heading font-semibold">
                    {{ t('admin.analytics.correct', { n: quiz.correct_count, percent: Math.round(percentOf(quiz.correct_count, quiz.total_attempts)) }) }}
                  </span>
                </div>
              </div>

              <!-- Answer distribution -->
              <div class="p-5 space-y-2.5">
                <div
                  v-for="(count, idx) in answerDistribution(quiz)"
                  :key="idx"
                  class="flex items-center gap-3"
                >
                  <span
                    class="flex-shrink-0 w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center"
                    :class="Number(idx) === quiz.correct_index
                      ? 'bg-navy text-on-navy'
                      : 'bg-panel text-quiet'"
                  >
                    {{ ['A','B','C','D'][Number(idx)] }}
                  </span>
                  <div class="flex-1 bg-panel rounded-full h-2 overflow-hidden">
                    <div
                      class="h-2 rounded-full transition-all duration-500"
                      :class="Number(idx) === quiz.correct_index ? 'bg-navy' : 'bg-field'"
                      :style="{ width: fillWidth(percentOf(count, quiz.total_attempts)) }"
                    />
                  </div>
                  <span class="text-xs text-quiet w-12 text-end">
                    {{ count }} <span class="text-quiet">({{ Math.round(percentOf(count, quiz.total_attempts)) }}%)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </template>

    </template>

    <!-- Page speed: loads and fails on its own, apart from the lesson table -->
    <section v-if="!selectedLesson" data-test="speed" aria-labelledby="speed-title">
      <div class="mb-3">
        <h2 id="speed-title" class="font-semibold text-heading">{{ t('admin.analytics.speed') }}</h2>
        <p class="text-xs text-quiet mt-0.5">{{ t('admin.analytics.speedHint') }}</p>
      </div>

      <div v-if="speedError" role="alert" class="rounded-[14px] border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">
        {{ t('admin.analytics.speedError') }}
      </div>
      <div v-else-if="!speed" class="bg-panel rounded-[14px] h-24 animate-pulse" />
      <div v-else-if="speed.length === 0" class="rounded-[14px] border border-divider bg-card px-5 py-10 text-center text-quiet text-sm">
        {{ t('admin.analytics.speedNoData') }}
      </div>

      <div v-else class="grid gap-4 sm:grid-cols-2">
        <div v-for="row in speed" :key="row.device" class="athar-card">
          <h3 class="font-semibold text-heading text-sm mb-3">{{ t(`admin.analytics.${row.device}`) }}</h3>
          <dl class="space-y-3">
            <div v-for="m in METRICS" :key="m.key" class="flex items-start justify-between gap-3">
              <dt class="text-xs text-quiet">{{ t(`admin.analytics.${m.key}`) }}</dt>
              <dd class="text-end">
                <template v-if="row[m.key].count">
                  <p class="font-semibold text-heading">{{ m.format(row[m.key].p75) }}</p>
                  <p class="text-xs" :class="row[m.key].p75 <= m.target ? 'text-body' : 'text-danger'">
                    <i :class="['pi', row[m.key].p75 <= m.target ? 'pi-check-circle' : 'pi-exclamation-triangle']" aria-hidden="true" />
                    {{ t(row[m.key].p75 <= m.target ? 'admin.analytics.meets' : 'admin.analytics.misses', { target: m.format(m.target) }) }}
                  </p>
                  <p class="text-xs text-quiet">{{ t('admin.analytics.samples', { n: row[m.key].count }) }}</p>
                </template>
                <p v-else class="text-xs text-quiet">{{ t('admin.analytics.notMeasured') }}</p>
              </dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, onMounted } from 'vue'
import { progressApi } from '@/api/progress'
import { vitalsApi } from '@/api/vitals'
import { percentOf, fillWidth } from '@/utils/chartData'

const { t } = useI18n()

const stats = ref([])
const loading = ref(true)
const error = ref('')
const selectedLesson = ref(null)
const detail = ref(null)
const detailLoading = ref(false)
const speed = ref(null)
const speedError = ref(false)

// Targets for the 75th percentile of visits.
const METRICS = [
  { key: 'lcp', target: 2500, format: v => t('admin.analytics.seconds', { n: v / 1000 }) },
  { key: 'inp', target: 200, format: v => t('admin.analytics.milliseconds', { n: v }) },
  { key: 'cls', target: 0.1, format: v => String(v) },
]

async function loadSpeed() {
  try {
    const { results } = await vitalsApi.getAdmin()
    speed.value = results.filter(row => row.page === 'all').sort((a, b) => b.device.localeCompare(a.device))
  } catch {
    speedError.value = true
  }
}

function answerDistribution(quiz) {
  // Return ordered by index 0,1,2,3
  const dist = quiz.answer_distribution || {}
  const maxIdx = Math.max(...Object.keys(dist).map(Number), 3)
  const result = {}
  for (let i = 0; i <= maxIdx; i++) {
    result[i] = dist[String(i)] || 0
  }
  return result
}

function pickLesson(slug) {
  if (!slug) {
    selectedLesson.value = null
    detail.value = null
    return
  }
  loadDetail(slug)
}

async function loadDetail(slug) {
  selectedLesson.value = slug
  detailLoading.value = true
  try {
    detail.value = await progressApi.getAdminLessonStats(slug)
  } catch {
    detail.value = null
  } finally {
    detailLoading.value = false
  }
}

onMounted(loadSpeed)

onMounted(async () => {
  try {
    stats.value = await progressApi.getAdminLessonStats(null)
  } catch {
    error.value = t('admin.analytics.loadError')
  } finally {
    loading.value = false
  }
})
</script>
