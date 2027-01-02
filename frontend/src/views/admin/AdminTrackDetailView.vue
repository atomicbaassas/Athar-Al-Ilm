<template>
  <!-- Pattern: Detail / Record -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="track?.title || t('admin.common.track')">
      <template v-if="track" #actions>
        <RouterLink :to="{ name: 'admin-track-edit', params: { slug: route.params.slug } }" class="athar-btn-primary">
          <i class="pi pi-pencil" aria-hidden="true" />{{ t('admin.trackEditor.editTrack') }}
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Skeleton -->
    <div v-if="loading" class="space-y-3 animate-pulse" aria-hidden="true">
      <div v-for="n in 4" :key="n" class="h-16 rounded-card bg-panel" />
    </div>

    <div v-else-if="loadError" class="text-center py-16 text-quiet">{{ loadError }}</div>

    <div v-else-if="!track" class="text-center py-16 text-quiet">{{ t('admin.trackDetail.notFound') }}</div>

    <div v-else class="space-y-8">

      <!-- Summary -->
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-body">
        <AdminPill :tone="track.is_published ? 'on' : 'off'">{{ t(track.is_published ? 'admin.common.published' : 'admin.common.draft') }}</AdminPill>
        <span>{{ t('admin.trackDetail.subjectCount', subjects.length) }}</span>
        <span>{{ t('admin.trackDetail.totalLessons', totalLessons) }}</span>
        <span dir="ltr" class="min-w-0 break-all font-mono text-quiet">{{ track.slug }}</span>
      </div>

      <!-- Subjects and their lessons -->
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-base font-semibold text-body">
            {{ t('admin.common.subjects') }}
            <span class="ms-1.5 text-xs font-normal text-quiet">({{ subjects.length }})</span>
          </h2>
          <RouterLink :to="{ name: 'admin-subject-new', params: { slug: route.params.slug } }" class="athar-btn-secondary">
            <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.trackDetail.addSubject') }}
          </RouterLink>
        </div>

        <AdminList :count="subjects.length" :empty-title="t('admin.trackDetail.noSubjects')">
          <template v-for="subj in sortedSubjects" :key="subj.slug">
            <AdminRow :title="subj.title" :subtitle="t('admin.trackDetail.lessonCount', { n: (lessons[subj.slug] || []).length })" @open="toggleSubject(subj.slug)">
              <template #lead>
                <button
                  type="button"
                  :aria-label="t('admin.trackDetail.lessonsIn', { name: subj.title })" :aria-expanded="expanded.has(subj.slug)" @click="toggleSubject(subj.slug)"
                  class="relative z-10 flex h-11 w-11 items-center justify-center text-body"
                >
                  <i class="pi" :class="expanded.has(subj.slug) ? 'pi-chevron-down' : 'pi-chevron-right icon-dir'" aria-hidden="true" />
                </button>
              </template>
              <template #badges>
                <AdminPill :tone="subj.is_published ? 'on' : 'off'">{{ t(subj.is_published ? 'admin.common.published' : 'admin.common.draft') }}</AdminPill>
              </template>
              <template #menu>
                <AdminMenuItem icon="pi-pencil" :to="subjectEditRoute(subj)">{{ t('admin.trackDetail.editSubject') }}</AdminMenuItem>
                <AdminMenuItem icon="pi-plus" :to="lessonNewRoute(subj)">{{ t('admin.trackDetail.addLesson') }}</AdminMenuItem>
                <AdminMenuItem :icon="subj.is_published ? 'pi-eye-slash' : 'pi-eye'" @click="togglePublishSubject(subj)">
                  {{ t(subj.is_published ? 'admin.common.unpublish' : 'admin.common.publish') }}
                </AdminMenuItem>
                <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = { type: 'subject', item: subj }">{{ t('admin.trackDetail.deleteSubject') }}</AdminMenuItem>
              </template>
            </AdminRow>

            <!-- Lessons (expandable) -->
            <li v-if="expanded.has(subj.slug)" class="ps-6 sm:ps-12">
              <p v-if="loadingLessons[subj.slug] && !lessons[subj.slug]" class="px-4 py-3 text-xs text-quiet animate-pulse">
                {{ t('admin.trackDetail.loadingLessons') }}
              </p>
              <p v-else-if="!lessons[subj.slug]?.length" class="px-4 py-4 text-sm text-quiet">{{ t('admin.trackDetail.noLessons') }}</p>
              <ul v-else class="divide-y divide-divider">
                <AdminRow
                  v-for="lesson in sortedLessons(subj.slug)"
                  :key="lesson.slug"
                  :title="lesson.title"
                  :subtitle="t('admin.trackDetail.lessonMeta', { blocks: lesson.block_count, minutes: lesson.estimated_minutes })"
                  :to="lessonEditRoute(lesson)"
                >
                  <template #badges>
                    <AdminPill :tone="lesson.status === 'published' ? 'on' : 'off'">{{ t(lesson.status === 'published' ? 'admin.trackDetail.live' : 'admin.common.draft') }}</AdminPill>
                  </template>
                  <template #menu>
                    <AdminMenuItem icon="pi-pencil" :to="lessonEditRoute(lesson)">{{ t('admin.trackDetail.editLesson') }}</AdminMenuItem>
                    <AdminMenuItem :icon="lesson.status === 'published' ? 'pi-eye-slash' : 'pi-eye'" @click="togglePublishLesson(lesson, subj.slug)">
                      {{ t(lesson.status === 'published' ? 'admin.common.unpublish' : 'admin.common.publish') }}
                    </AdminMenuItem>
                    <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = { type: 'lesson', item: lesson, subjectSlug: subj.slug }">{{ t('admin.trackDetail.deleteLesson') }}</AdminMenuItem>
                  </template>
                </AdminRow>
              </ul>
              <div class="border-t border-divider px-4">
                <RouterLink :to="lessonNewRoute(subj)" class="inline-flex min-h-11 items-center text-xs font-medium text-navy hover:underline">
                  {{ t('admin.trackDetail.addLessonTo', { name: subj.title }) }}
                </RouterLink>
              </div>
            </li>
          </template>
        </AdminList>
      </div>

      <!-- Analytics -->
      <div class="space-y-5">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-body">{{ t('admin.trackDetail.analytics') }}</h2>
          <div v-if="trackStats" class="flex rounded-control border border-divider overflow-hidden text-xs">
            <button
              v-for="d in [7, 30, 90]"
              :key="d"
              @click="statsDays = d"
              class="min-h-11 min-w-11 px-2.5 py-1 transition-colors"
              :class="statsDays === d ? 'bg-navy text-white font-semibold' : 'text-quiet hover:text-body'"
            >
              {{ t('admin.trackDetail.daysShort', { n: d }) }}
            </button>
          </div>
        </div>

        <div v-if="loadingStats" class="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
          <div v-for="n in 4" :key="n" class="bg-panel rounded-card h-24" />
        </div>

        <template v-else-if="trackStats">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.enrolled') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.enrolled_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.notStarted', { n: trackStats.not_started_count.toLocaleString(locale) }) }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.inProgress') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.in_progress_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.startedNotFinished') }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.completed') }}</p>
              <p class="text-2xl font-semibold text-heading">{{ trackStats.completed_count.toLocaleString(locale) }}</p>
              <p class="text-xs text-quiet mt-1">{{ t('admin.trackDetail.finishedAll') }}</p>
            </div>
            <div class="athar-card">
              <p class="text-xs text-quiet mb-1">{{ t('admin.trackDetail.lastOpened') }}</p>
              <p v-if="trackStats.last_opened" class="text-sm font-semibold text-heading leading-tight">{{ formatLastOpened(trackStats.last_opened.viewed_at) }}</p>
              <p v-else class="text-2xl font-semibold text-quiet">—</p>
              <p v-if="trackStats.last_opened" class="text-xs text-quiet mt-1 truncate">{{ t('admin.trackDetail.openedBy', { name: trackStats.last_opened.user_name }) }}</p>
            </div>
          </div>

          <div class="athar-card">
            <h3 class="text-sm font-semibold text-heading mb-4">{{ t('admin.trackDetail.readersHeading', { n: statsDays }) }}</h3>
            <div class="relative h-56">
              <Bar v-if="readersHasData" :aria-label="t('admin.trackDetail.readersPerDay')" :data="readersData" :options="readersChartOptions" />
              <p v-else class="absolute inset-0 flex items-center justify-center text-sm text-quiet text-center px-4">
                {{ t('admin.trackDetail.noReaders', { n: statsDays }) }}
              </p>
            </div>
          </div>
        </template>

        <div v-else class="text-sm text-quiet py-6 text-center border-2 border-dashed border-divider rounded-card">
          {{ t('admin.trackDetail.analyticsError') }}
        </div>
      </div>
    </div>

    <ConfirmDelete
      v-if="deleteTarget"
      :title="t(deleteTarget.type === 'subject' ? 'admin.trackDetail.deleteSubjectHeading' : 'admin.trackDetail.deleteLessonHeading')"
      :busy="deleting" :error="deleteError" @close="deleteTarget = null" @confirm="doDelete"
    >
      <i18n-t :keypath="deleteTarget.type === 'subject' ? 'admin.trackDetail.deleteSubjectBody' : 'admin.trackDetail.deleteLessonBody'" tag="p">
        <template #name><strong>{{ deleteTarget.item.title }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

    <RouterView @saved="load" @close="router.replace({ name: 'admin-track-detail', params: { slug: route.params.slug } })" />

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip,
} from 'chart.js'
import { adminApi } from '@/api/admin'
import { formatDateTime } from '@/utils/datetime'
import { seriesChartData, hasSeriesValues, chartOptions } from '@/utils/chartData'

const { t, locale } = useI18n()

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip)

const route = useRoute()
const router = useRouter()

const track = ref(null)
const subjects = ref([])
const lessons = reactive({})
const loadingLessons = reactive({})
const expanded = ref(new Set())
const loading = ref(true)
const deleting = ref(false)
const deleteTarget = ref(null)
const deleteError = ref('')
const loadError = ref('')

const trackStats = ref(null)
const loadingStats = ref(true)
const statsDays = ref(30)

const readersHasData = computed(() => hasSeriesValues(trackStats.value?.readers_series))

const readersData = computed(() =>
  seriesChartData(trackStats.value?.readers_series, { label: t('admin.trackDetail.readers'), color: '#061238' })
)

const readersChartOptions = chartOptions()

function formatLastOpened(iso) {
  return formatDateTime(iso, { year: undefined })
}

async function loadStats() {
  loadingStats.value = true
  try {
    trackStats.value = await adminApi.getTrackStats(route.params.slug, statsDays.value)
  } catch {
    trackStats.value = null
  } finally {
    loadingStats.value = false
  }
}

watch(statsDays, loadStats)
watch(deleteTarget, () => { deleteError.value = '' })

const totalLessons = computed(() =>
  Object.values(lessons).reduce((sum, arr) => sum + arr.length, 0)
)

// Published items on top, then by manual order.
const sortedSubjects = computed(() =>
  [...subjects.value].sort((a, b) =>
    (Number(b.is_published) - Number(a.is_published)) || ((a.order ?? 0) - (b.order ?? 0))
  )
)

function sortedLessons(slug) {
  return [...(lessons[slug] || [])].sort((a, b) =>
    (Number(b.status === 'published') - Number(a.status === 'published')) || ((a.order ?? 0) - (b.order ?? 0))
  )
}

const subjectEditRoute = subj => ({ name: 'admin-subject-edit', params: { slug: route.params.slug, subject: subj.slug } })
const lessonNewRoute = subj => ({ name: 'admin-lesson-new', params: { slug: route.params.slug }, query: { subject: subj.slug } })
const lessonEditRoute = lesson => ({ name: 'admin-lesson-edit', params: { slug: route.params.slug, lesson: lesson.slug } })

function toggleSubject(slug) {
  const s = new Set(expanded.value)
  if (s.has(slug)) {
    s.delete(slug)
  } else {
    s.add(slug)
    if (!lessons[slug]) loadLessons(slug)
  }
  expanded.value = s
}

async function loadLessons(subjectSlug) {
  loadingLessons[subjectSlug] = true
  try {
    lessons[subjectSlug] = await adminApi.listLessons(subjectSlug)
  } finally {
    loadingLessons[subjectSlug] = false
  }
}

async function togglePublishSubject(subj) {
  const prev = subj.is_published
  subj.is_published = !prev
  try {
    await adminApi.updateSubject(subj.slug, { is_published: subj.is_published })
  } catch {
    subj.is_published = prev
  }
}

async function togglePublishLesson(lesson, subjectSlug) {
  const prev = lesson.status
  lesson.status = prev === 'published' ? 'draft' : 'published'
  try {
    await adminApi.updateLesson(lesson.slug, { status: lesson.status })
  } catch {
    lesson.status = prev
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    const { type, item, subjectSlug } = deleteTarget.value
    if (type === 'subject') {
      await adminApi.deleteSubject(item.slug)
      subjects.value = subjects.value.filter(s => s.slug !== item.slug)
    } else {
      await adminApi.deleteLesson(item.slug)
      if (subjectSlug && lessons[subjectSlug]) {
        lessons[subjectSlug] = lessons[subjectSlug].filter(l => l.slug !== item.slug)
      }
    }
    deleteTarget.value = null
  } catch (e) {
    deleteError.value = e.response?.data?.detail || t('admin.trackDetail.deleteError')
  } finally {
    deleting.value = false
  }
}

// Also run after a form saves or renames the track: what is on screen stays while it reloads.
async function load() {
  const slug = route.params.slug
  loadError.value = ''
  try {
    const [trackData, subjectsData] = await Promise.all([
      adminApi.getTrack(slug),
      adminApi.listSubjects(slug),
    ])
    track.value = trackData
    subjects.value = subjectsData
    // Drop the lessons of renamed or deleted subjects so the total stays right.
    for (const key of Object.keys(lessons)) {
      if (!subjectsData.some(s => s.slug === key)) delete lessons[key]
    }

    // Pre-load lessons for all subjects so counts are visible
    await Promise.all(subjectsData.map(s => loadLessons(s.slug).catch(() => {})))
  } catch (e) {
    track.value = null
    loadError.value = e.response?.status === 404
      ? t('admin.trackDetail.notFound')
      : t('admin.trackDetail.loadError')
  } finally {
    loading.value = false
  }
}

// A rename in the Edit track form changes the address under this page.
watch(() => route.params.slug, slug => {
  if (!slug) return // leaving the page
  load()
  loadStats()
})

onMounted(() => {
  loadStats()
  load()
})
</script>
