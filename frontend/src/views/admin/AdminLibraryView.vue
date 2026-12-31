<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.library.title')" :description="t('admin.library.subtitle')">
      <template #actions>
        <RouterLink :to="{ name: 'admin-book-new' }" class="athar-btn-primary">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          {{ t('admin.library.addBook') }}
        </RouterLink>
      </template>
    </AdminPageHeader>

    <!-- Error -->
    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">
      {{ error }}
    </div>

    <!-- Toolbar: search + sort + filters -->
    <div v-if="!loading && books.length > 0" class="mb-6 space-y-3">
      <div class="flex flex-col lg:flex-row gap-3">
        <!-- Search -->
        <div class="relative flex-1">
          <svg class="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-quiet pointer-events-none"
               fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8"/><path stroke-linecap="round" stroke-width="2" d="m21 21-4.35-4.35"/>
          </svg>
          <input
            :aria-label="t('admin.library.search')" v-model="searchQuery"
            type="search"
            :placeholder="t('admin.library.searchPlaceholder')"
            class="w-full border border-divider rounded-xl ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
          />
        </div>
        <!-- Sort -->
        <select
          :aria-label="t('admin.library.sortBooks')" v-model="sortBy"
          class="border border-divider rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        >
          <option value="order">{{ t('admin.library.sort.order') }}</option>
          <option value="newest">{{ t('admin.library.sort.newest') }}</option>
          <option value="oldest">{{ t('admin.library.sort.oldest') }}</option>
          <option value="title-asc">{{ t('admin.library.sort.titleAsc') }}</option>
          <option value="title-desc">{{ t('admin.library.sort.titleDesc') }}</option>
        </select>
      </div>

      <div class="flex flex-wrap items-center gap-3">
        <!-- Status -->
        <select
          :aria-label="t('admin.common.status')" v-model="statusFilter"
          class="border border-divider rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        >
          <option value="all">{{ t('admin.library.allStatus') }}</option>
          <option value="published">{{ t('admin.common.published') }}</option>
          <option value="draft">{{ t('admin.common.draft') }}</option>
        </select>
        <!-- Category -->
        <select
          :aria-label="t('admin.library.category')" v-model="categoryFilter"
          class="border border-divider rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        >
          <option value="">{{ t('admin.library.allCategories') }}</option>
          <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
        </select>
        <!-- Language -->
        <select
          :aria-label="t('admin.common.language')" v-model="languageFilter"
          class="border border-divider rounded-xl px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        >
          <option value="">{{ t('admin.library.allLanguages') }}</option>
          <option v-for="l in LANGUAGES" :key="l" :value="l">{{ t(`admin.bookEditor.lang.${l}`) }}</option>
        </select>

        <button
          v-if="hasActiveFilters"
          @click="resetFilters"
          class="text-sm text-quiet hover:text-navy transition-colors"
        >
          {{ t('admin.library.clearFilters') }}
        </button>

        <span class="ms-auto text-xs text-quiet">
          {{ t('admin.library.count', sorted.length) }}
        </span>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
      <div v-for="i in 10" :key="i" class="animate-pulse">
        <div class="aspect-[2/3] bg-panel rounded-2xl mb-3" />
        <div class="h-4 bg-panel rounded w-3/4 mb-2" />
        <div class="h-3 bg-panel rounded w-1/2" />
      </div>
    </div>

    <EmptyState
      v-else-if="books.length === 0"
      :title="t('admin.library.emptyTitle')"
      :description="t('admin.library.emptyText')"
    >
      <template #action>
        <RouterLink
          :to="{ name: 'admin-book-new' }"
          class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy/90 transition-colors"
        >
          {{ t('admin.library.addBook') }}
        </RouterLink>
      </template>
    </EmptyState>

    <EmptyState
      v-else-if="sorted.length === 0"
      :title="t('admin.library.noMatch')"
      :description="t('admin.library.noMatchText')"
      :clear-label="t('admin.library.clearAll')"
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
          <BrandCover v-else :seed="book.slug" :title="book.title" />

          <!-- Status badge -->
          <span
            class="absolute top-2 start-2 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md"
            :class="book.is_published
              ? 'bg-navy text-on-navy'
              : 'bg-black/40 text-white/80'"
          >
            {{ book.is_published ? t('admin.library.live') : t('admin.common.draft') }}
          </span>

          <!-- File type badges -->
          <div class="absolute bottom-2 start-2 flex gap-1">
            <span v-if="book.has_pdf"
                  class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-navy/80 text-white">
              PDF
            </span>
            <span v-if="book.has_audio"
                  class="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-navy text-white">
              {{ t('admin.library.audio') }}
            </span>
          </div>

          <!-- Hover overlay with actions -->
          <div class="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-200 flex items-center justify-center gap-2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
            <RouterLink
              :to="{ name: 'admin-book-edit', params: { slug: book.slug } }"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-body hover:text-navy transition-colors shadow-sm"
              :aria-label="t('admin.common.edit')"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
              </svg>
            </RouterLink>
            <button v-tooltip.top="book.is_published ? t('admin.common.unpublish') : t('admin.common.publish')"
              @click="togglePublish(book)"
              :aria-label="book.is_published ? t('admin.common.unpublish') : t('admin.common.publish')"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center transition-colors shadow-sm"
              :class="book.is_published ? 'text-heading hover:text-body' : 'text-quiet hover:text-heading'"
            >
              <svg v-if="book.is_published" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
              </svg>
              <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/>
              </svg>
            </button>
            <button v-tooltip.top="t('admin.common.delete')"
              @click="confirmDelete(book)"
              :aria-label="t('admin.common.delete')"
              class="w-9 h-9 bg-white rounded-xl flex items-center justify-center text-quiet hover:text-danger transition-colors shadow-sm"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Info below card -->
        <p class="font-semibold text-heading text-sm truncate leading-tight">{{ book.title }}</p>
        <p v-if="book.author" class="text-xs text-quiet mt-0.5 truncate">{{ book.author }}</p>
        <div v-if="book.category" class="mt-1.5">
          <span class="text-xs text-navy bg-navy/8 font-semibold px-2 py-0.5 rounded-md">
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
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11"
      >
        {{ t('admin.library.prev') }}
      </button>
      <template v-for="(p, i) in pageNumbers" :key="i">
        <span v-if="p === '…'" class="px-2 text-quiet select-none">…</span>
        <button
          v-else
          @click="goToPage(p)"
          class="min-w-[2.25rem] px-3 py-2 text-sm rounded-lg border transition-colors min-h-11"
          :class="p === currentPage
            ? 'bg-navy border-navy text-white font-semibold'
            : 'border-divider text-body hover:border-navy/40 hover:text-navy'"
        >
          {{ p }}
        </button>
      </template>
      <button
        @click="goToPage(currentPage + 1)"
        :disabled="currentPage === totalPages"
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11"
      >
        {{ t('admin.common.next') }}
      </button>
    </div>

    <!-- Delete modal -->
    <div
      v-if="deleteTarget"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm"
      @click.self="deleteTarget = null"
    >
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <div class="w-12 h-12 bg-danger-bg rounded-xl flex items-center justify-center mb-4">
          <svg class="w-6 h-6 text-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
          </svg>
        </div>
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.library.deleteTitle') }}</h3>
        <i18n-t keypath="admin.library.deleteText" tag="p" class="text-sm text-quiet mb-5">
          <template #title><strong>{{ deleteTarget.title }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button
            @click="deleteTarget = null"
            class="flex-1 px-4 py-2.5 text-sm text-body hover:text-heading border border-divider rounded-xl transition-colors min-h-11"
          >
            {{ t('admin.common.cancel') }}
          </button>
          <button
            :disabled="deleting"
            @click="doDelete"
            class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11"
          >
            {{ deleting ? t('admin.common.deleting') : t('admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import BrandCover from '@/components/common/BrandCover.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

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

onMounted(async () => {
  try {
    books.value = await adminApi.listBooks()
  } catch {
    error.value = t('admin.library.loadError')
  } finally {
    loading.value = false
  }
})
</script>
