<template>
  <!-- Pattern: List / Index -->
  <PageShell>
    <PageHeader
      title="Books for the Ummah"
      description="Scholar-reviewed Islamic books — read online, listen, or download. Free forever."
    />

    <!-- Search + filters -->
    <div class="mb-6 space-y-3">
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div class="relative flex-1">
          <svg
            class="absolute left-3 rtl:left-auto rtl:right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-body pointer-events-none"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search books…"
            class="athar-control pl-9 rtl:pl-3 rtl:pr-9"
            @input="debouncedSearch"
          />
        </div>

        <select
          v-model="langFilter"
          @change="fetchBooks"
          class="athar-control cursor-pointer sm:w-48"
        >
          <option value="">All Languages</option>
          <option value="en">English</option>
          <option value="ar">العربية</option>
          <option value="ur">اردو</option>
          <option value="fr">Français</option>
          <option value="id">Bahasa</option>
        </select>
      </div>

      <div v-if="categories.length" class="flex flex-wrap gap-2">
        <button
          @click="categoryFilter = ''; fetchBooks()"
          class="athar-chip"
          :class="categoryFilter === '' ? 'athar-chip--on' : ''"
        >
          All
        </button>
        <button
          v-for="cat in categories"
          :key="cat"
          @click="categoryFilter = cat; fetchBooks()"
          class="athar-chip"
          :class="categoryFilter === cat ? 'athar-chip--on' : ''"
        >
          {{ cat }}
        </button>
      </div>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      <div
        v-for="n in 8" :key="n"
        class="animate-pulse overflow-hidden rounded-2xl border border-divider bg-panel"
      >
        <div class="aspect-[3/4] bg-track"></div>
        <div class="p-3 space-y-2">
          <div class="h-3 rounded-full bg-track w-full"></div>
          <div class="h-3 rounded-full bg-panel w-2/3"></div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      role="alert"
      class="bg-danger-bg border border-danger/40 text-danger px-6 py-4 rounded-xl text-sm"
    >
      {{ error }}
    </div>

    <EmptyState
      v-else-if="books.length === 0 && (searchQuery || categoryFilter || langFilter)"
      title="No books match these filters"
      description="Try a broader search or reset filters."
      clear-label="Clear all filters"
      @clear="resetFilters"
    />
    <EmptyState
      v-else-if="books.length === 0"
      title="No books yet"
      description="Scholar-reviewed books will appear here when published."
    >
      <template #action>
        <RouterLink
          to="/learn"
          class="athar-btn-primary"
        >
          Start learning
        </RouterLink>
      </template>
    </EmptyState>

    <!-- Grid -->
    <div
      v-else
      class="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      <RouterLink
        v-for="book in books"
        :key="book.id"
        :to="{ name: 'book', params: { slug: book.slug } }"
        class="group flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus rounded-2xl"
      >
        <!-- Cover -->
        <div class="relative aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-black/5 shadow-sm transition-shadow duration-300 group-hover:shadow-md">
          <!-- Real cover -->
          <img
            v-if="book.cover_url && !brokenCovers.has(book.id)"
            :src="book.cover_url"
            :alt="book.title"
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            loading="lazy"
            @error="markCoverBroken(book.id)"
          />

          <!-- Branded fallback cover (deterministic per book) -->
          <BrandCover
            v-else
            :seed="book.slug || String(book.id)"
            :title="book.title"
            icon="pi-book"
          />


          <!-- Audio indicator (top-end) -->
          <div
            v-if="book.has_audio"
            class="absolute top-2.5 end-2.5 w-6 h-6 rounded-full flex items-center justify-center bg-navy shadow-md"
            title="Audiobook available"
          >
            <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
              <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
            </svg>
          </div>
        </div>

        <!-- Info -->
        <div class="pt-3 flex flex-col">
          <h3 class="text-heading text-sm font-semibold leading-snug line-clamp-2 group-hover:text-heading transition-colors duration-200">
            {{ book.title }}
          </h3>
          <p class="text-body text-xs mt-1 truncate">{{ book.author || 'Unknown' }}</p>

          <p v-if="metaLine(book)" class="mt-1 text-xs text-body">{{ metaLine(book) }}</p>
        </div>
      </RouterLink>
    </div>
  </PageShell>
</template>

<script setup>
import { ref, onMounted, onServerPrefetch } from 'vue'
import { libraryApi } from '@/api/library'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import BrandCover from '@/components/common/BrandCover.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const ssr            = useSsrDataStore()
const books          = ref(ssr.get('library:books') ?? [])

useSeo(() => {
  const url = `${SEO_ORIGIN}/library`
  const published = (books.value || []).filter((b) => b && b.slug && b.title)
  return {
    title: 'Islamic Library',
    description: 'Free Islamic books: read online, listen as audiobook, or download. Scholar-reviewed collection for every Muslim.',
    url,
    jsonLd: published.length
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Athar Al \'Ilm Library',
          itemListElement: published.map((b, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: b.title,
            url: `${SEO_ORIGIN}/library/${b.slug}`,
          })),
        }
      : undefined,
  }
})
const categories     = ref([])
const loading        = ref(ssr.get('library:books') == null)
const error          = ref('')

// Prerender the default (unfiltered) book grid into the static HTML.
onServerPrefetch(async () => {
  try {
    books.value = await libraryApi.getBooks()
    ssr.set('library:books', books.value)
  } catch {
    /* leave empty; client surfaces the error */
  } finally {
    loading.value = false
  }
})
const searchQuery    = ref('')
const categoryFilter = ref('')
const langFilter     = ref('')

let debounceTimer = null

// Books whose real cover image failed to load show the branded fallback.
const brokenCovers = ref(new Set())
function markCoverBroken(id) {
  brokenCovers.value = new Set(brokenCovers.value).add(id)
}

function metaLine(book) {
  const parts = []
  if (book.page_count) parts.push(`${book.page_count} pages`)
  if (book.volume_count > 1) parts.push(`${book.volume_count} volumes`)
  if (book.language && book.language !== 'en') parts.push(book.language.toUpperCase())
  return parts.join(' · ')
}

function debouncedSearch() {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(fetchBooks, 350)
}

async function fetchBooks() {
  error.value   = ''
  loading.value = true
  try {
    const params = {}
    if (searchQuery.value)    params.q        = searchQuery.value
    if (categoryFilter.value) params.category  = categoryFilter.value
    if (langFilter.value)     params.language  = langFilter.value
    books.value = await libraryApi.getBooks(params)
  } catch {
    error.value = 'Failed to load books. Please try again.'
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  searchQuery.value    = ''
  categoryFilter.value = ''
  langFilter.value     = ''
  fetchBooks()
}

onMounted(async () => {
  // Books are prerendered/hydrated; only fetch if we have none (avoids the
  // skeleton flash). Categories (filter chips) aren't prerendered — load them.
  if (!books.value.length) fetchBooks()
  try {
    categories.value = await libraryApi.getCategories()
  } catch {
    /* filter chips are non-critical */
  }
})
</script>
