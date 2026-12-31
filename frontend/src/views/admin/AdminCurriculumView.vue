<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.curriculum.title')">
      <template #meta>
        <p class="mt-1 text-sm text-body">
          {{ t(filterStatus !== 'all' || search ? 'admin.curriculum.trackCountFiltered' : 'admin.curriculum.trackCount', filteredTracks.length) }}
        </p>
      </template>
      <template #actions>
        <RouterLink :to="{ name: 'admin-track-new' }" class="athar-btn-primary">
          {{ t('admin.curriculum.newTrack') }}
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Search + Sort + Filter bar -->
    <div class="flex flex-wrap gap-3 mb-6">
      <!-- Search -->
      <div class="relative flex-1 min-w-[200px] max-w-sm">
        <svg class="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-quiet pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
        </svg>
        <input
          :aria-label="t('admin.curriculum.search')" v-model="search"
          type="text"
          :placeholder="t('admin.curriculum.searchPlaceholder')"
          class="w-full ps-9 pe-4 py-2 border border-divider rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        />
      </div>

      <!-- Sort -->
      <select
        :aria-label="t('admin.curriculum.sort')" v-model="sortBy"
        class="border border-divider rounded-xl px-3 py-2 text-sm bg-white text-body focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
      >
        <option value="published_first">{{ t('admin.curriculum.sortPublished') }}</option>
        <option value="order">{{ t('admin.curriculum.sortManual') }}</option>
        <option value="title_asc">{{ t('admin.curriculum.sortTitleAsc') }}</option>
        <option value="title_desc">{{ t('admin.curriculum.sortTitleDesc') }}</option>
        <option value="draft_first">{{ t('admin.curriculum.sortDraft') }}</option>
      </select>

      <!-- Filter -->
      <div class="flex rounded-xl border border-divider overflow-hidden bg-white text-sm">
        <button
          v-for="opt in [['all','admin.common.all'], ['published','admin.common.published'], ['draft','admin.curriculum.drafts']]"
          :key="opt[0]"
          @click="filterStatus = opt[0]"
          class="min-h-11 px-3 py-2 transition-colors"
          :class="filterStatus === opt[0] ? 'bg-navy text-white font-semibold' : 'text-quiet hover:text-body'"
        >
          {{ t(opt[1]) }}
        </button>
      </div>
    </div>

    <!-- Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
      <div v-for="i in 6" :key="i" class="bg-panel rounded-2xl h-56" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm">
      {{ error }}
    </div>

    <EmptyState
      v-else-if="filteredTracks.length === 0 && tracks.length === 0"
      :title="t('admin.curriculum.emptyTitle')"
      :description="t('admin.curriculum.emptyBody')"
    >
      <template #action>
        <RouterLink
          :to="{ name: 'admin-track-new' }"
          class="inline-flex items-center justify-center min-h-11 px-5 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy/90 transition-colors"
        >
          {{ t('admin.curriculum.createTrack') }}
        </RouterLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="filteredTracks.length === 0"
      :title="t('admin.curriculum.noMatchTitle')"
      :description="t('admin.curriculum.noMatchBody')"
      :clear-label="t('admin.curriculum.clearFilters')"
      @clear="clearFilters"
    />

    <!-- Track cards grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="track in filteredTracks"
        :key="track.slug"
        class="group bg-white border border-divider rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-navy/20 transition-all duration-200 flex flex-col"
      >
        <!-- Thumbnail / gradient placeholder -->
        <div class="relative aspect-[16/7] overflow-hidden shrink-0">
          <img
            v-if="track.thumbnail_url"
            :src="track.thumbnail_url"
            :alt="track.title"
            class="w-full h-full object-cover"
          />
          <BrandCover v-else :seed="track.slug" />

          <!-- Status + audience badges -->
          <div class="absolute top-2.5 end-2.5 flex items-center gap-1.5">
            <span
              v-if="track.audience === 'selected'"
              :title="t('admin.curriculum.betaHint')"
              class="text-xs font-semibold px-2 py-0.5 rounded-md shadow-sm bg-highlight text-on-highlight"
            >
              {{ t('admin.curriculum.beta') }}
            </span>
            <span
              class="text-xs font-semibold px-2 py-0.5 rounded-md shadow-sm"
              :class="track.is_published ? 'bg-navy text-on-navy' : 'bg-white/95 text-body border border-divider'"
            >
              {{ t(track.is_published ? 'admin.common.published' : 'admin.common.draft') }}
            </span>
          </div>

          <!-- Hover action overlay -->
          <div class="absolute top-2.5 start-2.5 hidden group-hover:flex gap-1.5">
            <button v-tooltip.top="t(track.is_published ? 'admin.common.unpublish' : 'admin.common.publish')"
              @click.stop="togglePublish(track)"
              :aria-label="t(track.is_published ? 'admin.common.unpublish' : 'admin.common.publish')"
              class="min-h-11 min-w-11 w-11 h-11 bg-white/95 rounded-lg shadow-sm flex items-center justify-center text-quiet hover:text-navy transition-colors"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path v-if="track.is_published" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
                <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0zM2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
              </svg>
            </button>
            <button v-tooltip.top="t('admin.curriculum.deleteTrack')"
              @click.stop="deleteTarget = track"
              :aria-label="t('admin.curriculum.deleteTrack')"
              class="min-h-11 min-w-11 w-11 h-11 bg-white/95 rounded-lg shadow-sm flex items-center justify-center text-quiet hover:text-danger transition-colors"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Card body -->
        <div class="p-5 flex flex-col flex-1">
          <h3 class="font-semibold text-heading mb-1 truncate text-base">{{ track.title }}</h3>
          <p class="text-sm text-quiet line-clamp-2 mb-4 flex-1 leading-relaxed">
            {{ track.description || t('admin.curriculum.noDescription') }}
          </p>

          <div class="flex items-center justify-between">
            <span class="text-xs text-quiet">
              {{ subjectCounts[track.slug] !== undefined ? t('admin.curriculum.subjectCount', subjectCounts[track.slug]) : '…' }}
            </span>
            <RouterLink
              :to="{ name: 'admin-track-detail', params: { slug: track.slug } }"
              class="text-xs font-semibold text-navy hover:text-link-hover flex items-center gap-1 transition-colors"
            >
              {{ t('admin.curriculum.manage') }}
              <svg class="icon-dir w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"/>
              </svg>
            </RouterLink>
          </div>
        </div>
      </div>
    </div>

    <!-- Delete confirm modal -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
      @click.self="deleteTarget = null"
    >
      <div class="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-2">{{ t('admin.curriculum.deleteHeading') }}</h3>
        <p class="text-sm text-quiet mb-5">
          <template v-for="(part, i) in t('admin.curriculum.deleteBody', { name: '{name}' }).split('{name}')" :key="i"><strong v-if="i">{{ deleteTarget.title }}</strong>{{ part }}</template>
        </p>
        <p v-if="deleteError" class="text-xs text-danger bg-danger-bg border border-danger/40 rounded-lg px-3 py-2 mb-4">
          {{ deleteError }}
        </p>
        <div class="flex gap-3 justify-end">
          <button @click="deleteTarget = null" class="px-4 py-2 text-sm text-body hover:text-heading">{{ t('admin.common.cancel') }}</button>
          <button
            :disabled="deleting"
            @click="doDelete"
            class="px-4 py-2 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11"
          >
            {{ t(deleting ? 'admin.common.deleting' : 'admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BrandCover from '@/components/common/BrandCover.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'

const { t } = useI18n()

const tracks = ref([])
const subjectCounts = reactive({})
const loading = ref(true)
const error = ref('')
const search = ref('')
const sortBy = ref('published_first')
const filterStatus = ref('all')
const deleteTarget = ref(null)
const deleting = ref(false)
const deleteError = ref('')

watch(deleteTarget, () => { deleteError.value = '' })

function clearFilters() {
  search.value = ''
  filterStatus.value = 'all'
  sortBy.value = 'published_first'
}

const filteredTracks = computed(() => {
  let list = [...tracks.value]

  if (search.value.trim()) {
    const q = search.value.toLowerCase()
    list = list.filter(t => t.title.toLowerCase().includes(q) || (t.description || '').toLowerCase().includes(q))
  }

  if (filterStatus.value === 'published') list = list.filter(t => t.is_published)
  else if (filterStatus.value === 'draft') list = list.filter(t => !t.is_published)

  if (sortBy.value === 'title_asc') list.sort((a, b) => a.title.localeCompare(b.title))
  else if (sortBy.value === 'title_desc') list.sort((a, b) => b.title.localeCompare(a.title))
  else if (sortBy.value === 'order') list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  else if (sortBy.value === 'draft_first') list.sort((a, b) => Number(a.is_published) - Number(b.is_published))
  else list.sort((a, b) => (Number(b.is_published) - Number(a.is_published)) || ((a.order ?? 0) - (b.order ?? 0)))

  return list
})

async function togglePublish(track) {
  const prev = track.is_published
  track.is_published = !prev
  try {
    await adminApi.updateTrack(track.slug, { is_published: track.is_published })
  } catch {
    track.is_published = prev
  }
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteTrack(deleteTarget.value.slug)
    tracks.value = tracks.value.filter(t => t.slug !== deleteTarget.value.slug)
    deleteTarget.value = null
  } catch (e) {
    deleteError.value = e.response?.data?.detail || t('admin.curriculum.deleteError')
  } finally {
    deleting.value = false
  }
}

onMounted(async () => {
  try {
    tracks.value = await adminApi.listTracks()
    // Load subject counts in background (non-blocking)
    tracks.value.forEach(async (t) => {
      try {
        const subjects = await adminApi.listSubjects(t.slug)
        subjectCounts[t.slug] = subjects.length
      } catch {
        subjectCounts[t.slug] = 0
      }
    })
  } catch {
    error.value = t('admin.curriculum.loadError')
  } finally {
    loading.value = false
  }
})
</script>
