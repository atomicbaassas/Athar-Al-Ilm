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
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.curriculum.newTrack') }}
        </RouterLink>
      </template>
    </AdminPageHeader>

    <div class="flex flex-wrap gap-3">
      <SearchBox v-model="search" :label="t('admin.curriculum.search')" :placeholder="t('admin.curriculum.searchPlaceholder')" />

      <select :aria-label="t('admin.curriculum.sort')" v-model="sortBy" class="athar-control w-auto flex-1 sm:flex-none">
        <option value="published_first">{{ t('admin.curriculum.sortPublished') }}</option>
        <option value="order">{{ t('admin.curriculum.sortManual') }}</option>
        <option value="title_asc">{{ t('admin.curriculum.sortTitleAsc') }}</option>
        <option value="title_desc">{{ t('admin.curriculum.sortTitleDesc') }}</option>
        <option value="draft_first">{{ t('admin.curriculum.sortDraft') }}</option>
      </select>

      <div class="flex overflow-hidden rounded-control border border-field bg-card text-sm">
        <button
          v-for="opt in [['all','admin.common.all'], ['published','admin.common.published'], ['draft','admin.curriculum.drafts']]"
          :key="opt[0]"
          type="button"
          :aria-pressed="filterStatus === opt[0]"
          @click="filterStatus = opt[0]"
          class="min-h-11 px-3 py-2 transition-colors"
          :class="filterStatus === opt[0] ? 'bg-navy text-on-navy font-semibold' : 'text-quiet hover:text-body'"
        >
          {{ t(opt[1]) }}
        </button>
      </div>
    </div>

    <AdminList
      :count="filteredTracks.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.curriculum.emptyTitle')"
      :empty-text="t('admin.curriculum.emptyBody')"
      :filtered="tracks.length > 0"
      :no-match-title="t('admin.curriculum.noMatchTitle')"
      :no-match-text="t('admin.curriculum.noMatchBody')"
      :clear-label="t('admin.curriculum.clearFilters')"
      @clear="clearFilters"
    >
      <template #empty>
        <RouterLink :to="{ name: 'admin-track-new' }" class="athar-btn-primary">{{ t('admin.curriculum.createTrack') }}</RouterLink>
      </template>
      <AdminRow
        v-for="track in filteredTracks"
        :key="track.slug"
        :title="track.title"
        :subtitle="track.description || t('admin.curriculum.noDescription')"
        :to="{ name: 'admin-track-detail', params: { slug: track.slug } }"
      >
        <template #lead>
          <img v-if="track.thumbnail_url" :src="track.thumbnail_url" alt="" class="h-full w-full object-cover" />
          <BrandCover v-else :seed="track.slug" variant="thumb" />
        </template>
        <template #badges>
          <AdminPill :tone="track.is_published ? 'on' : 'off'">{{ t(track.is_published ? 'admin.common.published' : 'admin.common.draft') }}</AdminPill>
          <AdminPill v-if="track.audience === 'selected'" tone="note" class="relative" :title="t('admin.curriculum.betaHint')">{{ t('admin.curriculum.beta') }}</AdminPill>
        </template>
        <p class="mt-0.5 text-xs text-quiet md:hidden">{{ subjectCountLabel(track) }}</p>
        <template #side>
          <span>{{ subjectCountLabel(track) }}</span>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-folder-open" :to="{ name: 'admin-track-detail', params: { slug: track.slug } }">{{ t('admin.curriculum.manage') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-pencil" :to="{ name: 'admin-track-edit', params: { slug: track.slug } }">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem :icon="track.is_published ? 'pi-eye-slash' : 'pi-eye'" @click="togglePublish(track)">
            {{ t(track.is_published ? 'admin.common.unpublish' : 'admin.common.publish') }}
          </AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = track">{{ t('admin.curriculum.deleteTrack') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.curriculum.deleteHeading')" :busy="deleting" :error="deleteError" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.curriculum.deleteBody" tag="p">
        <template #name><strong>{{ deleteTarget.title }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

    <RouterView @saved="load" @close="router.replace({ name: 'admin-curriculum' })" />
  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BrandCover from '@/components/common/BrandCover.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { adminApi } from '@/api/admin'
import { useRouter } from 'vue-router'

const { t } = useI18n()
const router = useRouter()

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

function subjectCountLabel(track) {
  const n = subjectCounts[track.slug]
  return n !== undefined ? t('admin.curriculum.subjectCount', n) : '…'
}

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

// Also run after a form saves: the rows stay on screen while it reloads.
async function load() {
  error.value = ''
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
}

onMounted(load)
</script>
