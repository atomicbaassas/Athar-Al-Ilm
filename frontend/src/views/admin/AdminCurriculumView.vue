<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader title="Curriculum">
      <template #meta>
        <p class="mt-1 text-sm text-gray-600">
          {{ filteredTracks.length }} track{{ filteredTracks.length !== 1 ? 's' : '' }}
          <template v-if="filterStatus !== 'all' || search"> matching filters</template>
        </p>
      </template>
      <template #actions>
        <RouterLink :to="{ name: 'admin-track-new' }" class="athar-btn-primary">
          + New track
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Search + Sort + Filter bar -->
    <div class="flex flex-wrap gap-3 mb-6">
      <!-- Search -->
      <div class="relative flex-1 min-w-[200px] max-w-sm">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
        <input
          v-model="search"
          type="text"
          placeholder="Search tracks…"
          class="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
        />
      </div>

      <!-- Sort -->
      <select
        v-model="sortBy"
        class="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
      >
        <option value="published_first">Published first (default)</option>
        <option value="order">Manual order</option>
        <option value="title_asc">Title A–Z</option>
        <option value="title_desc">Title Z–A</option>
        <option value="draft_first">Drafts first</option>
      </select>

      <!-- Filter -->
      <div class="flex rounded-xl border border-gray-200 overflow-hidden bg-white text-sm">
        <button
          v-for="opt in [['all','All'], ['published','Published'], ['draft','Drafts']]"
          :key="opt[0]"
          @click="filterStatus = opt[0]"
          class="min-h-11 px-3 py-2 transition-colors"
          :class="filterStatus === opt[0] ? 'bg-[#0B3D2E] text-white font-semibold' : 'text-gray-500 hover:text-gray-700'"
        >
          {{ opt[1] }}
        </button>
      </div>
    </div>

    <!-- Skeleton -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
      <div v-for="i in 6" :key="i" class="bg-gray-100 rounded-2xl h-56" />
    </div>

    <!-- Error -->
    <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl text-sm">
      {{ error }}
    </div>

    <EmptyState
      v-else-if="filteredTracks.length === 0 && tracks.length === 0"
      title="No tracks yet"
      description="Create a track to start building curriculum."
    >
      <template #action>
        <RouterLink
          :to="{ name: 'admin-track-new' }"
          class="inline-flex items-center justify-center min-h-11 px-5 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold hover:bg-[#0B3D2E]/90 transition-colors"
        >
          Create track
        </RouterLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="filteredTracks.length === 0"
      title="No tracks match these filters"
      description="Try a broader search or reset filters."
      clear-label="Clear all filters"
      @clear="clearFilters"
    />

    <!-- Track cards grid -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div
        v-for="track in filteredTracks"
        :key="track.slug"
        class="group bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-[#0B3D2E]/20 transition-all duration-200 flex flex-col"
      >
        <!-- Thumbnail / solid color placeholder -->
        <div class="relative aspect-[16/7] overflow-hidden shrink-0">
          <img
            v-if="track.thumbnail_url"
            :src="track.thumbnail_url"
            :alt="track.title"
            class="w-full h-full object-cover"
          />
          <div
            v-else
            class="w-full h-full flex items-center justify-center text-3xl font-semibold text-white/60"
            :style="{ backgroundColor: coverColor(track.title) }"
          >
            {{ track.title.charAt(0).toUpperCase() }}
          </div>

          <!-- Status + audience badges -->
          <div class="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            <span
              v-if="track.audience === 'selected'"
              title="Only visible to selected testers"
              class="text-xs font-semibold px-2 py-0.5 rounded-md shadow-sm bg-amber-400 text-amber-950"
            >
              Beta
            </span>
            <span
              class="text-xs font-semibold px-2 py-0.5 rounded-md shadow-sm"
              :class="track.is_published ? 'bg-emerald-500 text-white' : 'bg-white/95 text-gray-600 border border-gray-200'"
            >
              {{ track.is_published ? 'Published' : 'Draft' }}
            </span>
          </div>

          <!-- Hover action overlay -->
          <div class="absolute top-2.5 left-2.5 hidden group-hover:flex gap-1.5">
            <button v-tooltip.top="track.is_published ? 'Unpublish' : 'Publish'"
              @click.stop="togglePublish(track)"
              :aria-label="track.is_published ? 'Unpublish' : 'Publish'"
              class="w-9 h-9 bg-white/95 rounded-lg shadow-sm flex items-center justify-center text-gray-500 hover:text-[#0B3D2E] transition-colors"
            >
              <EyeOff v-if="track.is_published" class="w-3.5 h-3.5" aria-hidden="true" />
              <Eye v-else class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button v-tooltip.top="'Delete track'"
              @click.stop="deleteTarget = track"
              aria-label="Delete track"
              class="w-9 h-9 bg-white/95 rounded-lg shadow-sm flex items-center justify-center text-gray-500 hover:text-red-500 transition-colors"
            >
              <Trash2 class="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Card body -->
        <div class="p-5 flex flex-col flex-1">
          <h3 class="font-semibold text-gray-900 mb-1 truncate text-base">{{ track.title }}</h3>
          <p class="text-sm text-gray-400 line-clamp-2 mb-4 flex-1 leading-relaxed">
            {{ track.description || 'No description.' }}
          </p>

          <div class="flex items-center justify-between">
            <span class="text-xs text-gray-400">
              {{ subjectCounts[track.slug] !== undefined ? subjectCounts[track.slug] + ' subject' + (subjectCounts[track.slug] !== 1 ? 's' : '') : '…' }}
            </span>
            <RouterLink
              :to="{ name: 'admin-track-detail', params: { slug: track.slug } }"
              class="text-xs font-semibold text-[#0B3D2E] hover:text-[#1f6b52] flex items-center gap-1 transition-colors"
            >
              Manage
              <ChevronRight class="w-3.5 h-3.5" aria-hidden="true" />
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
        <h3 class="font-semibold text-gray-900 mb-2">Delete Track?</h3>
        <p class="text-sm text-gray-500 mb-5">
          "<strong>{{ deleteTarget.title }}</strong>" will be permanently deleted. This cannot be undone.
          Subjects in this track must be removed first.
        </p>
        <p v-if="deleteError" class="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">
          {{ deleteError }}
        </p>
        <div class="flex gap-3 justify-end">
          <button @click="deleteTarget = null" class="px-4 py-2 text-sm text-gray-600 hover:text-gray-900">Cancel</button>
          <button
            :disabled="deleting"
            @click="doDelete"
            class="px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11"
          >
            {{ deleting ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { ChevronRight, Eye, EyeOff, Search, Trash2 } from '@lucide/vue'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'
import { coverColor } from '@/utils/coverColor'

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
    deleteError.value = e.response?.data?.detail || 'Could not delete this track. Try again.'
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
    error.value = 'Could not load tracks. This account needs author access.'
  } finally {
    loading.value = false
  }
})
</script>
