<template>
  <!-- Pattern: List / Index -->
  <PageHeader
    :title="t('library.title')"
    :description="t('library.description')"
  />
  <PageShell>
    <!-- Search + filters -->
    <div class="flex gap-3">
      <SearchBox v-model="searchQuery" :label="t('library.search')" @input="debouncedSearch" />
      <FilterSheet :groups="filterGroups" />
    </div>

    <div class="mt-8">
      <!-- While filtering, the books on screen stay until the new ones arrive. -->
      <AtharLoader v-if="loading && !books.length" :label="t('library.loading')" />

      <!-- Error -->
      <div
        v-else-if="error"
        role="alert"
        class="rounded-card border border-danger/40 bg-danger-bg px-6 py-4 text-danger"
      >
        {{ error }}
      </div>

      <EmptyState
        v-else-if="books.length === 0 && (searchQuery || categoryFilter || langFilter)"
        :title="t('library.noMatchTitle')"
        :description="t('library.noMatchText')"
        :clear-label="t('library.clear')"
        @clear="resetFilters"
      />
      <EmptyState
        v-else-if="books.length === 0"
        :title="t('library.emptyTitle')"
        :description="t('library.emptyText')"
      >
        <template #action>
          <RouterLink to="/learn" class="athar-btn-main">{{ t('library.startLearning') }}</RouterLink>
        </template>
      </EmptyState>

      <!-- Grid -->
      <div
        v-else
        v-dock="'libraryCovers'"
        :aria-busy="loading ? 'true' : undefined"
        class="grid grid-cols-[repeat(auto-fill,minmax(min(250px,100%),1fr))] gap-x-8 gap-y-9"
      >
        <RouterLink
          v-for="(book, i) in books"
          :key="book.id"
          :to="{ name: 'book', params: { slug: book.slug } }"
          class="dock-item block"
        >
          <div class="relative aspect-[3/4] overflow-hidden rounded-e-card rounded-s-control">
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
              :title="t('library.audiobook')"
            >
              <i class="pi pi-headphones" aria-hidden="true" />
              <span class="sr-only">{{ t('library.audiobook') }}</span>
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
          <p class="text-body" :class="hasCover(book) ? '' : 'mt-3.5'" dir="auto">{{ book.author || t('library.unknownAuthor') }}</p>
          <p v-if="metaLine(book)" class="text-sm text-quiet">{{ metaLine(book) }}</p>
        </RouterLink>
      </div>
    </div>
  </PageShell>
</template>

<script setup>
import { computed, ref, watch, onMounted, onServerPrefetch } from 'vue'
import { useI18n } from 'vue-i18n'
import { libraryApi } from '@/api/library'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import BrandCover from '@/components/common/BrandCover.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import FilterSheet from '@/components/common/FilterSheet.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

const { t }          = useI18n()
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
const categories     = ref(ssr.get('library:categories') ?? [])
const loading        = ref(ssr.get('library:books') == null)
const error          = ref('')

// Prerender the default (unfiltered) book grid and its subjects into the static HTML.
onServerPrefetch(async () => {
  try {
    categories.value = await libraryApi.getCategories()
    ssr.set('library:categories', categories.value)
  } catch {
    /* the client loads them */
  }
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
const filterGroups = computed(() => [
  {
    label: t('library.subject'),
    model: categoryFilter,
    off: '',
    options: [{ value: '', label: t('library.all') }, ...categories.value.map((cat) => ({ value: cat, label: cat }))],
  },
  {
    label: t('library.language'),
    model: langFilter,
    off: '',
    options: [
      { value: '', label: t('library.allLanguages') },
      { value: 'en', label: 'English', lang: 'en' },
      { value: 'ar', label: 'العربية', lang: 'ar' },
      { value: 'ur', label: 'اردو', lang: 'ur' },
      { value: 'fr', label: 'Français', lang: 'fr' },
      { value: 'id', label: 'Bahasa', lang: 'id' },
    ],
  },
])
watch([categoryFilter, langFilter], () => fetchBooks())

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
  if (book.page_count) parts.push(t('library.pages', { n: book.page_count }))
  if (book.volume_count > 1) parts.push(t('library.volumes', { n: book.volume_count }))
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
    error.value = t('library.loadError')
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  // Changing either filter fetches by itself.
  const filtered = categoryFilter.value || langFilter.value
  searchQuery.value    = ''
  categoryFilter.value = ''
  langFilter.value     = ''
  if (!filtered) fetchBooks()
}

onMounted(async () => {
  // Prerendered books and subjects are already on screen; fetch the books only if there are none.
  if (!books.value.length) fetchBooks()
  try {
    categories.value = await libraryApi.getCategories()
  } catch {
    /* the subject filter is non-critical */
  }
})
</script>
