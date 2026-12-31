<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.library.title')" :description="t('admin.library.subtitle')">
      <template #actions>
        <RouterLink :to="{ name: 'admin-book-new' }" class="athar-btn-primary">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.library.addBook') }}
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Toolbar: search + sort + filters -->
    <div v-if="!loading && books.length > 0" class="space-y-3">
      <div class="flex flex-wrap gap-3">
        <SearchBox v-model="searchQuery" :label="t('admin.library.search')" :placeholder="t('admin.library.searchPlaceholder')" />
        <select :aria-label="t('admin.library.sortBooks')" v-model="sortBy" class="athar-control w-auto flex-1 sm:flex-none">
          <option value="order">{{ t('admin.library.sort.order') }}</option>
          <option value="newest">{{ t('admin.library.sort.newest') }}</option>
          <option value="oldest">{{ t('admin.library.sort.oldest') }}</option>
          <option value="title-asc">{{ t('admin.library.sort.titleAsc') }}</option>
          <option value="title-desc">{{ t('admin.library.sort.titleDesc') }}</option>
        </select>
        <select :aria-label="t('admin.common.status')" v-model="statusFilter" class="athar-control w-auto flex-1 sm:flex-none">
          <option value="all">{{ t('admin.library.allStatus') }}</option>
          <option value="published">{{ t('admin.common.published') }}</option>
          <option value="draft">{{ t('admin.common.draft') }}</option>
        </select>
        <select :aria-label="t('admin.library.category')" v-model="categoryFilter" class="athar-control w-auto flex-1 sm:flex-none">
          <option value="">{{ t('admin.library.allCategories') }}</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <select :aria-label="t('admin.common.language')" v-model="languageFilter" class="athar-control w-auto flex-1 sm:flex-none">
          <option value="">{{ t('admin.library.allLanguages') }}</option>
          <option v-for="l in LANGUAGES" :key="l" :value="l">{{ t(`admin.bookEditor.lang.${l}`) }}</option>
        </select>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <button v-if="hasActiveFilters" type="button" class="min-h-11 text-sm text-body hover:text-heading" @click="resetFilters">
          {{ t('admin.library.clearFilters') }}
        </button>
        <span class="ms-auto text-sm text-body">{{ t('admin.library.count', sorted.length) }}</span>
      </div>
    </div>

    <AdminList
      :count="paged.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.library.emptyTitle')"
      :empty-text="t('admin.library.emptyText')"
      :filtered="books.length > 0 && hasActiveFilters"
      :no-match-title="t('admin.library.noMatch')"
      :no-match-text="t('admin.library.noMatchText')"
      :clear-label="t('admin.library.clearAll')"
      @clear="resetFilters"
    >
      <template #empty>
        <RouterLink :to="{ name: 'admin-book-new' }" class="athar-btn-primary">{{ t('admin.library.addBook') }}</RouterLink>
      </template>
      <AdminRow
        v-for="book in paged"
        :key="book.slug"
        :title="book.title"
        :subtitle="[book.author, book.category].filter(Boolean).join(' · ')"
        :to="{ name: 'admin-book-edit', params: { slug: book.slug } }"
      >
        <template #lead>
          <img v-if="book.cover_url" :src="book.cover_url" alt="" class="h-full w-full object-cover" />
          <BrandCover v-else variant="thumb" :seed="book.slug" />
        </template>
        <template #badges>
          <AdminPill :tone="book.is_published ? 'on' : 'off'">{{ book.is_published ? t('admin.library.live') : t('admin.common.draft') }}</AdminPill>
        </template>
        <template #side>
          <AdminPill v-if="book.has_pdf">PDF</AdminPill>
          <AdminPill v-if="book.has_audio">{{ t('admin.library.audio') }}</AdminPill>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" :to="{ name: 'admin-book-edit', params: { slug: book.slug } }">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem :icon="book.is_published ? 'pi-eye-slash' : 'pi-eye'" @click="togglePublish(book)">
            {{ book.is_published ? t('admin.common.unpublish') : t('admin.common.publish') }}
          </AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="confirmDelete(book)">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex flex-wrap items-center justify-center gap-1.5">
      <button type="button" class="athar-chip disabled:opacity-40" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">
        {{ t('admin.library.prev') }}
      </button>
      <template v-for="(p, i) in pageNumbers" :key="i">
        <span v-if="p === '…'" class="px-2 text-quiet select-none">…</span>
        <button v-else type="button" class="athar-chip" :class="p === currentPage && 'border-navy bg-navy text-on-navy'" @click="goToPage(p)">
          {{ p }}
        </button>
      </template>
      <button type="button" class="athar-chip disabled:opacity-40" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">
        {{ t('admin.common.next') }}
      </button>
    </div>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.library.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.library.deleteText" tag="p">
        <template #title><strong>{{ deleteTarget.title }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

    <!-- The add and edit form: a pop-up over this list (routes admin-book-new / admin-book-edit). -->
    <RouterView @saved="load" @close="router.replace({ name: 'admin-library' })" />

  </PageShell>
</template>

<script setup>
import BrandCover from '@/components/common/BrandCover.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()
const router = useRouter()

const books = ref([])
const loading = ref(true)
const error = ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

// ── Search / filters / sort / pagination (all client-side) ──────────────────
const searchQuery    = ref('')
const statusFilter   = ref('all')     // all | published | draft
const categoryFilter = ref('')
const languageFilter = ref('')
const sortBy         = ref('order')   // order | newest | oldest | title-asc | title-desc
const currentPage    = ref(1)
const pageSize       = 12

const LANGUAGES = ['en', 'ar', 'ur', 'fr', 'id', 'other']

const categories = computed(() =>
  [...new Set(books.value.map(b => b.category).filter(Boolean))].sort((a, b) => a.localeCompare(b))
)

const hasActiveFilters = computed(() =>
  !!searchQuery.value || statusFilter.value !== 'all' || !!categoryFilter.value || !!languageFilter.value
)

const filtered = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return books.value.filter(b => {
    if (q && !`${b.title} ${b.author || ''}`.toLowerCase().includes(q)) return false
    if (statusFilter.value === 'published' && !b.is_published) return false
    if (statusFilter.value === 'draft' && b.is_published) return false
    if (categoryFilter.value && b.category !== categoryFilter.value) return false
    if (languageFilter.value && b.language !== languageFilter.value) return false
    return true
  })
})

const sorted = computed(() => {
  const arr = [...filtered.value]
  switch (sortBy.value) {
    case 'title-asc':  return arr.sort((a, b) => (a.title || '').localeCompare(b.title || ''))
    case 'title-desc': return arr.sort((a, b) => (b.title || '').localeCompare(a.title || ''))
    case 'newest':     return arr.sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    case 'oldest':     return arr.sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    default:           return arr.sort((a, b) =>
      (Number(b.is_published) - Number(a.is_published)) ||
      ((a.order ?? 0) - (b.order ?? 0)) ||
      (a.title || '').localeCompare(b.title || ''))
  }
})

const totalPages = computed(() => Math.max(1, Math.ceil(sorted.value.length / pageSize)))

const paged = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return sorted.value.slice(start, start + pageSize)
})

const pageNumbers = computed(() => {
  const tp = totalPages.value
  const cur = currentPage.value
  const out = []
  for (let i = 1; i <= tp; i++) {
    if (i === 1 || i === tp || (i >= cur - 1 && i <= cur + 1)) out.push(i)
    else if (out[out.length - 1] !== '…') out.push('…')
  }
  return out
})

// Reset to first page when the result set changes.
watch([searchQuery, statusFilter, categoryFilter, languageFilter, sortBy], () => {
  currentPage.value = 1
})
// Clamp the page if results shrink (e.g. after a delete).
watch(totalPages, (tp) => {
  if (currentPage.value > tp) currentPage.value = tp
})

function resetFilters() {
  searchQuery.value = ''
  statusFilter.value = 'all'
  categoryFilter.value = ''
  languageFilter.value = ''
}

function goToPage(p) {
  currentPage.value = Math.min(Math.max(1, p), totalPages.value)
}

async function togglePublish(book) {
  const prev = book.is_published
  book.is_published = !prev
  try {
    await adminApi.updateBook(book.slug, { is_published: book.is_published })
  } catch {
    book.is_published = prev
  }
}

function confirmDelete(book) {
  deleteTarget.value = book
}

async function doDelete() {
  if (!deleteTarget.value) return
  deleting.value = true
  try {
    await adminApi.deleteBook(deleteTarget.value.slug)
    books.value = books.value.filter(b => b.slug !== deleteTarget.value.slug)
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

// Also runs after a save: `loading` is already false then, so the list does not flash.
async function load() {
  try {
    books.value = await adminApi.listBooks()
    error.value = ''
  } catch {
    error.value = t('admin.library.loadError')
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>
