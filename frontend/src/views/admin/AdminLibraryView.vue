<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader title="Library" description="Manage books, PDFs and audio files.">
      <template #actions>
        <RouterLink :to="{ name: 'admin-book-new' }" class="athar-btn-primary">
          <Plus class="w-4 h-4" aria-hidden="true" />
          Add book
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Error -->
    <div v-if="error" class="bg-red-50 border border-red-200 text-red-700 px-5 py-4 rounded-xl text-sm mb-6">
      {{ error }}
    </div>

    <!-- Toolbar: search + sort + filters -->
    <div v-if="!loading && books.length > 0" class="mb-6 space-y-3">
      <div class="flex flex-col lg:flex-row gap-3">
        <!-- Search -->
        <div class="relative flex-1">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search by title or author…"
            class="w-full border border-gray-200 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
          />
        </div>
        <!-- Sort -->
        <select
          v-model="sortBy"
          class="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
        >
          <option value="order">Published first</option>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="title-asc">Title A–Z</option>
          <option value="title-desc">Title Z–A</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Status -->
        <select
          v-model="statusFilter"
          class="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
        >
          <option value="all">All status</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
        </select>
        <!-- Category -->
        <select
          v-model="categoryFilter"
          class="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
        >
          <option value="">All categories</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <!-- Language -->
        <select
          v-model="languageFilter"
          class="border border-gray-200 rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0B3D2E]/40 min-h-11"
        >
          <option value="">All languages</option>
          <option v-for="l in LANGUAGES" :key="l.value" :value="l.value">{{ l.label }}</option>
        </select>

        <button
          v-if="hasActiveFilters"
          @click="resetFilters"
          class="text-sm text-gray-500 hover:text-[#0B3D2E] transition-colors"
        >
          Clear filters
        </button>

        <span class="ml-auto text-xs text-gray-400">
          {{ sorted.length }} book{{ sorted.length === 1 ? '' : 's' }}
        </span>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <div v-for="i in 10" :key="i" class="animate-pulse">
        <div class="aspect-[2/3] bg-gray-100 rounded-2xl mb-3" />
        <div class="h-4 bg-gray-100 rounded w-3/4 mb-2" />
        <div class="h-3 bg-gray-100 rounded w-1/2" />
      </div>
    </div>

    <EmptyState
      v-else-if="books.length === 0"
      title="No books yet"
      description="Add a book so learners can read, listen, or download."
    >
      <template #action>
        <RouterLink
          :to="{ name: 'admin-book-new' }"
          class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-[#0B3D2E] text-white text-sm font-semibold hover:bg-[#0B3D2E]/90 transition-colors"
        >
          Add book
        </RouterLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="sorted.length === 0"
      title="No books match these filters"
      description="Try a broader search or reset filters."
      clear-label="Clear all filters"
      @clear="resetFilters"
    />

    <!-- Book grid -->
    <div v-else class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <div
        v-for="book in paged"
        :key="book.slug"
        class="group"
      >
        <!-- Cover -->
        <div class="relative aspect-[2/3] rounded-2xl overflow-hidden mb-3 shadow-sm group-hover:shadow-lg transition-shadow duration-200">

          <img
            v-if="book.cover_url"
            :src="book.cover_url"
            :alt="book.title"
            class="w-full h-full object-cover"
          />
          <!-- Placeholder cover -->
          <div
            v-else
            class="w-full h-full flex flex-col items-center justify-center"
            :style="placeholderStyle(book.title)"
          >
            <Book class="w-10 h-10 text-white/40 mb-2" :stroke-width="1.5" aria-hidden="true" />
            <span class="text-white/60 text-xs font-medium px-3 text-center line-clamp-2 leading-tight">{{ book.title }}</span>
          </div>

          <!-- Status badge -->
          <span
            class="absolute top-2 left-2 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md"
            :class="book.is_published
              ? 'bg-emerald-500/90 text-white'
              : 'bg-black/40 text-white/80'"
          >
            {{ book.is_published ? 'Live' : 'Draft' }}
          </span>

          <!-- File type badges -->
          <div class="absolute bottom-2 left-2 flex gap-1">
            <span v-if="book.has_pdf"
                  class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#0B3D2E]/80 text-white">
              PDF
            </span>
            <span v-if="book.has_audio"
                  class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-purple-500/80 text-white">
              Audio
            </span>
          </div>

          <!-- Hover overlay with actions -->
          <div class="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
            <RouterLink
              :to="{ name: 'admin-book-edit', params: { slug: book.slug } }"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-gray-700 hover:text-[#0B3D2E] transition-colors shadow-sm"
              aria-label="Edit"
            >
              <SquarePen class="w-4 h-4" aria-hidden="true" />
            </RouterLink>
            <button v-tooltip.top="book.is_published ? 'Unpublish' : 'Publish'"
              @click="togglePublish(book)"
              :aria-label="book.is_published ? 'Unpublish' : 'Publish'"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center transition-colors shadow-sm"
              :class="book.is_published ? 'text-emerald-600 hover:text-gray-600' : 'text-gray-400 hover:text-emerald-600'"
            >
              <Eye v-if="book.is_published" class="w-4 h-4" aria-hidden="true" />
              <EyeOff v-else class="w-4 h-4" aria-hidden="true" />
            </button>
            <button v-tooltip.top="'Delete'"
              @click="confirmDelete(book)"
              aria-label="Delete"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors shadow-sm"
            >
              <Trash2 class="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <!-- Info below card -->
        <p class="font-semibold text-gray-900 text-sm truncate leading-tight">{{ book.title }}</p>
        <p v-if="book.author" class="text-xs text-gray-400 mt-0.5 truncate">{{ book.author }}</p>
        <div v-if="book.category" class="mt-1.5">
          <span class="text-xs text-[#0B3D2E] bg-[#0B3D2E]/8 font-semibold px-2 py-0.5 rounded-md">
            {{ book.category }}
          </span>
        </div>
      </div>
    </div>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex items-center justify-center gap-1.5 mt-8">
      <button
        @click="goToPage(currentPage - 1)"
        :disabled="currentPage === 1"
        class="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:border-[#0B3D2E]/40 hover:text-[#0B3D2E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11"
      >
        Prev
      </button>
      <template v-for="(p, i) in pageNumbers" :key="i">
        <span v-if="p === '…'" class="px-2 text-gray-400 select-none">…</span>
        <button
          v-else
          @click="goToPage(p)"
          class="min-w-[2.25rem] px-3 py-2 text-sm rounded-lg border transition-colors min-h-11"
          :class="p === currentPage
            ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white font-semibold'
            : 'border-gray-200 text-gray-600 hover:border-[#0B3D2E]/40 hover:text-[#0B3D2E]'"
        >
          {{ p }}
        </button>
      </template>
      <button
        @click="goToPage(currentPage + 1)"
        :disabled="currentPage === totalPages"
        class="px-3 py-2 text-sm rounded-lg border border-gray-200 text-gray-600 hover:border-[#0B3D2E]/40 hover:text-[#0B3D2E] disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11"
      >
        Next
      </button>
    </div>

    <!-- Delete modal -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
      @click.self="deleteTarget = null"
    >
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <div class="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center mb-4">
          <Trash2 class="w-6 h-6 text-red-500" aria-hidden="true" />
        </div>
        <h3 class="font-semibold text-gray-900 mb-1">Delete Book?</h3>
        <p class="text-sm text-gray-500 mb-5">
          "<strong>{{ deleteTarget.title }}</strong>" will be permanently removed. This cannot be undone.
        </p>
        <div class="flex gap-3">
          <button
            @click="deleteTarget = null"
            class="flex-1 px-4 py-2.5 text-sm text-gray-600 hover:text-gray-900 border border-gray-200 rounded-xl transition-colors min-h-11"
          >
            Cancel
          </button>
          <button
            :disabled="deleting"
            @click="doDelete"
            class="flex-1 px-4 py-2.5 bg-red-500 hover:bg-red-600 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11"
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
import { ref, computed, watch, onMounted } from 'vue'
import { Book, Eye, EyeOff, Plus, Search, SquarePen, Trash2 } from '@lucide/vue'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'
import { coverColor } from '@/utils/coverColor'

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

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'Arabic' },
  { value: 'ur', label: 'Urdu' },
  { value: 'fr', label: 'French' },
  { value: 'id', label: 'Indonesian' },
  { value: 'other', label: 'Other' },
]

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

function placeholderStyle(title) {
  return { backgroundColor: coverColor(title) }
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

onMounted(async () => {
  try {
    books.value = await adminApi.listBooks()
  } catch {
    error.value = 'Could not load books. This account needs author access.'
  } finally {
    loading.value = false
  }
})
</script>
