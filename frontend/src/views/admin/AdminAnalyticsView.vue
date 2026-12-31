<template>
  <!-- Pattern: Analytics / Reporting -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader title="Analytics" description="Lesson completions &amp; quiz answers across all users">
      <template #actions>
        <label class="sr-only" for="analytics-lesson">Lesson</label>
        <select
          id="analytics-lesson"
          :value="selectedLesson ?? ''"
          :disabled="loading || stats.length === 0"
          class="athar-control min-h-11 min-w-0 max-w-full rounded-xl border border-gray-200 bg-white px-3 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-navy/40"
          @change="pickLesson($event.target.value)"
        >
          <option value="">All lessons</option>
          <option v-for="row in stats" :key="row.lesson_slug" :value="row.lesson_slug">{{ row.lesson_slug }}</option>
        </select>
      </template>
    </AdminPageHeader>

    <!-- Loading -->
    <div v-if="loading" class="space-y-3 animate-pulse">
      <div v-for="n in 5" :key="n" class="bg-gray-100 rounded-2xl h-14" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl text-sm">
      {{ error }}
    </div>

    <template v-else>

      <!-- Summary table -->
      <div v-if="!selectedLesson" class="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm">
        <div class="px-5 py-4 border-b border-gray-100">
          <h2 class="font-semibold text-gray-800">Lesson Completions</h2>
          <p class="text-xs text-gray-400 mt-0.5">Click a lesson to see quiz breakdown</p>
        </div>

        <div v-if="stats.length === 0" class="px-5 py-10 text-center text-gray-400 text-sm">
          No completion data yet.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-gray-100 text-xs text-gray-400 uppercase tracking-wider">
              <th class="px-5 py-3 text-start font-medium">Lesson</th>
              <th class="px-5 py-3 text-end font-medium">Completions</th>
              <th class="px-5 py-3 text-end font-medium w-10"></th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in stats"
              :key="row.lesson_slug"
              @click="loadDetail(row.lesson_slug)"
              class="border-b border-gray-50 last:border-0 hover:bg-gray-50 cursor-pointer transition-colors"
            >
              <td class="px-5 py-3 font-medium text-gray-800 font-mono text-xs">{{ row.lesson_slug }}</td>
              <td class="px-5 py-3 text-end">
                <span class="inline-flex items-center justify-center bg-navy/10 text-navy text-xs font-semibold rounded-full px-2.5 py-0.5 min-w-[2rem]">
                  {{ row.completion_count }}
                </span>
              </td>
              <td class="px-5 py-3 text-end text-gray-300 hover:text-navy transition-colors">
                <svg class="w-4 h-4 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
                </svg>
              </td>
            </tr>
          </tbody>
          </table>
        </div>
      </div>

      <!-- Lesson detail: quiz breakdown -->
      <template v-else>
        <!-- Detail loading -->
        <div v-if="detailLoading" class="space-y-3 animate-pulse">
          <div class="bg-gray-100 rounded-2xl h-20" />
          <div class="bg-gray-100 rounded-2xl h-40" />
        </div>

        <template v-else-if="detail">
          <!-- Completion summary -->
          <div class="athar-card">
            <p class="text-xs text-gray-400 uppercase tracking-wider mb-1">Lesson</p>
            <p class="font-semibold text-gray-900 font-mono text-sm mb-3">{{ detail.lesson_slug }}</p>
            <div class="flex items-center gap-2">
              <span class="text-3xl font-semibold text-navy">{{ detail.completion_count }}</span>
              <span class="text-gray-500 text-sm">users completed this lesson</span>
            </div>
          </div>

          <!-- Quiz blocks -->
          <div v-if="Object.keys(detail.quiz_stats).length === 0" class="text-center py-10 text-gray-400 text-sm bg-white border border-gray-100 rounded-2xl">
            No quiz attempts recorded for this lesson.
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="(quiz, blockOrder) in detail.quiz_stats"
              :key="blockOrder"
              class="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm"
            >
              <!-- Quiz header -->
              <div class="bg-gray-50 px-5 py-4 border-b border-gray-100">
                <p class="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1">
                  Quiz Block {{ blockOrder }}
                </p>
                <p class="font-semibold text-gray-800 text-sm">{{ quiz.question || '—' }}</p>
                <div class="flex items-center gap-4 mt-2 text-xs text-gray-400">
                  <span>{{ quiz.total_attempts }} attempt{{ quiz.total_attempts !== 1 ? 's' : '' }}</span>
                  <span class="text-emerald-600 font-semibold">
                    {{ quiz.correct_count }} correct
                    ({{ quiz.total_attempts > 0 ? Math.round(quiz.correct_count / quiz.total_attempts * 100) : 0 }}%)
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
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-500'"
                  >
                    {{ ['A','B','C','D'][Number(idx)] }}
                  </span>
                  <div class="flex-1 bg-gray-100 rounded-full h-2 overflow-hidden">
                    <div
                      class="h-2 rounded-full transition-all duration-500"
                      :class="Number(idx) === quiz.correct_index ? 'bg-emerald-500' : 'bg-gray-300'"
                      :style="{ width: fillWidth(percentOf(count, quiz.total_attempts)) }"
                    />
                  </div>
                  <span class="text-xs text-gray-500 w-12 text-end">
                    {{ count }} <span class="text-gray-300">({{ Math.round(percentOf(count, quiz.total_attempts)) }}%)</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </template>
      </template>

    </template>
  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, onMounted } from 'vue'
import { progressApi } from '@/api/progress'
import { percentOf, fillWidth } from '@/utils/chartData'

const stats = ref([])
const loading = ref(true)
const error = ref('')
const selectedLesson = ref(null)
const detail = ref(null)
const detailLoading = ref(false)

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

onMounted(async () => {
  try {
    stats.value = await progressApi.getAdminLessonStats(null)
  } catch {
    error.value = 'Could not load analytics. This account needs admin access.'
  } finally {
    loading.value = false
  }
})
</script>
