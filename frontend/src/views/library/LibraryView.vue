<template>
  <!-- Pattern: List / Index -->
  <PageHeader
    title="Books for the Ummah"
    description="Scholar-reviewed Islamic books to read online, listen to or download."
  />
  <PageShell>
    <!-- Search + filters -->
    <div class="flex flex-wrap gap-3">
      <SearchBox v-model="searchQuery" label="Search books" @input="debouncedSearch" />
      <select
        v-model="langFilter"
        @change="fetchBooks"
        aria-label="Book language"
        class="athar-control !w-auto flex-[0_1_220px]"
      >
        <option value="">All languages</option>
        <option value="en">English</option>
        <option value="ar">العربية</option>
        <option value="ur">اردو</option>
        <option value="fr">Français</option>
        <option value="id">Bahasa</option>
      </select>
    </div>

    <div v-if="categories.length" role="group" aria-label="Subject" class="mt-4 flex flex-wrap gap-2.5">
      <button
        v-for="cat in ['', ...categories]"
        :key="cat"
        type="button"
        :aria-pressed="categoryFilter === cat"
        class="athar-chip min-h-[46px] px-[22px]"
        :class="categoryFilter === cat ? 'border-navy bg-navy text-on-navy' : ''"
        @click="categoryFilter = cat; fetchBooks()"
      >
        {{ cat || 'All' }}
      </button>
    </div>

    <div class="mt-8">
      <AtharLoader v-if="loading" label="Loading books" />

      <!-- Error -->
      <div
        v-else-if="error"
        role="alert"
        class="rounded-[14px] border border-danger/40 bg-danger-bg px-6 py-4 text-danger"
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
          <RouterLink to="/learn" class="athar-btn-main">Start learning</RouterLink>
        </template>
      </EmptyState>

      <!-- Grid -->
      <div
        v-else
        v-dock="'libraryCovers'"
        class="grid grid-cols-[repeat(auto-fill,minmax(min(250px,100%),1fr))] gap-x-8 gap-y-9"
      >
        <RouterLink
          v-for="(book, i) in books"
          :key="book.id"
          :to="{ name: 'book', params: { slug: book.slug } }"
          class="dock-item block"
        >
          <div class="relative aspect-[3/4] overflow-hidden rounded-e-[12px] rounded-s-[4px]">
            <!-- Real cover; its title is printed under it, so the picture is decorative -->
            <img
              v-if="hasCover(book)"
              :src="book.cover_url"
              alt=""
              class="h-full w-full object-cover"
              loading="lazy"
              @error="markCoverBroken(book.id)"
            />

            <!-- Branded fallback cover: navy, marigold, coral in turn -->
            <BrandCover
              v-else
              :seed="book.slug || String(book.id)"
              :step="i"
              :title="book.title"
              icon="pi-book"
            />

            <!-- Audio indicator (top-end) -->
            <span
              v-if="book.has_audio"
              class="absolute end-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-field bg-card text-heading"
              title="Audiobook available"
            >
              <i class="pi pi-headphones" aria-hidden="true" />
              <span class="sr-only">Audiobook available</span>
            </span>
          </div>

          <!-- The drawn cover is hidden from screen readers, so its title is repeated for them. -->
          <h3
            class="mt-3.5"
            :class="hasCover(book) ? 'line-clamp-2 font-medium text-heading' : 'sr-only'"
            dir="auto"
          >
            {{ book.title }}
          </h3>
          <p class="text-body" :class="hasCover(book) ? '' : 'mt-3.5'" dir="auto">{{ book.author || 'Unknown' }}</p>
          <p v-if="metaLine(book)" class="text-[15px] text-quiet">{{ metaLine(book) }}</p>
        </RouterLink>
      </div>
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
import SearchBox from '@/components/common/SearchBox.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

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

function hasCover(book) {
  return !!book.cover_url && !brokenCovers.value.has(book.id)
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
