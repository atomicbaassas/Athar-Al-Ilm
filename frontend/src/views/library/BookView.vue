<template>
  <!-- Pattern: Detail / Record -->
  <PageShell width="detail">

    <!-- ── Loading skeleton ──────────────────────────────────────────── -->
    <div v-if="loading" class="animate-pulse space-y-6">
      <div class="h-8 bg-panel rounded-xl w-2/3"></div>
      <div class="h-4 bg-panel rounded-xl w-1/3"></div>
      <div class="h-[60vh] bg-panel rounded-2xl"></div>
    </div>

    <!-- ── Error ─────────────────────────────────────────────────────── -->
    <div
      v-else-if="error"
      role="alert"
      class="bg-danger-bg border border-danger/40 text-danger px-6 py-4 rounded-xl text-sm"
    >
      {{ error }}
    </div>

    <!-- ── Content ───────────────────────────────────────────────────── -->
    <template v-else-if="book">
      <PageHeader :title="book.title" :description="book.author || 'Unknown Author'" />

      <!-- Desktop: viewer left, info right | Mobile: info first, then viewer -->
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">

        <!-- ── Info panel ─────────────────────────────────────────── -->
        <div class="order-1 lg:order-2 space-y-4">
          <div class="athar-card">
            <div class="aspect-[3/4] max-w-[160px] mx-auto rounded-xl overflow-hidden mb-4 bg-panel">
              <img v-if="book.cover_url && !coverBroken" :src="book.cover_url" :alt="book.title"
                   class="w-full h-full object-cover" @error="brokenCoverUrl = book.cover_url" />
              <BrandCover v-else :seed="book.slug || String(book.id)" :title="book.title" icon="pi-book" />
            </div>

            <p v-if="book.category" class="text-xs font-semibold uppercase tracking-wider text-heading mb-2">
              {{ book.category }}
            </p>

            <p v-if="infoLine" class="text-sm text-body mb-4">{{ infoLine }}</p>

            <!-- Volume selector (multi-volume books) -->
            <div v-if="isMultiVolume" class="mb-4">
              <p class="text-sm font-semibold text-heading mb-2">{{ volumes.length }} Volumes</p>
              <div class="space-y-2 max-h-72 overflow-y-auto">
                <button
                  v-for="(vol, i) in volumes"
                  :key="i"
                  type="button"
                  @click="selectVolume(i)"
                  class="w-full min-h-11 text-left flex items-center gap-3 rounded-xl px-3 py-2 border transition-colors"
                  :class="i === selectedIndex
                    ? 'border-field bg-highlight'
                    : 'border-divider hover:border-field'"
                >
                  <span class="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-semibold"
                        :class="i === selectedIndex ? 'bg-navy text-on-navy' : 'bg-panel text-body'">
                    {{ vol.number }}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block text-sm font-semibold truncate text-heading">
                      {{ vol.title || `Volume ${vol.number}` }}
                    </span>
                    <span v-if="vol.page_count" class="block text-xs text-body">{{ vol.page_count }} pages</span>
                  </span>
                </button>
              </div>
            </div>

            <div class="flex flex-col gap-2">
              <a v-if="currentPdfUrl"
                 :href="currentPdfUrl"
                 download
                 target="_blank"
                 rel="noopener noreferrer"
                 class="athar-btn-primary w-full"
              >
                {{ isMultiVolume ? `Download Vol ${currentVolume?.number}` : 'Download PDF' }}
              </a>
              <a v-if="currentPdfUrl"
                 :href="currentPdfUrl"
                 target="_blank"
                 rel="noopener noreferrer"
                 class="athar-btn-secondary w-full"
              >
                Open in new tab
              </a>
            </div>
          </div>

          <!-- Description -->
          <div v-if="book.description" class="athar-card">
            <h2 class="text-sm font-semibold text-heading mb-3">About this book</h2>
            <p class="text-body text-sm leading-relaxed"
               :class="descExpanded ? '' : 'line-clamp-4'">
              {{ book.description }}
            </p>
            <button v-if="book.description.length > 200"
                    type="button"
                    @click="descExpanded = !descExpanded"
                    class="inline-flex min-h-11 items-center text-heading text-sm font-semibold hover:underline">
              {{ descExpanded ? 'Show less' : 'Read more' }}
            </button>
          </div>

          <!-- Tags -->
          <p v-if="book.tags?.length" class="text-xs text-body leading-relaxed">
            <span v-for="tag in book.tags" :key="tag" class="me-2">#{{ tag }}</span>
          </p>
        </div>

        <!-- ── PDF / Audio viewer ──────────────────────────────────── -->
        <div class="order-2 lg:order-1 space-y-4 min-w-0">

          <!-- Audio player -->
          <div v-if="book.audio_url" class="athar-card">
            <div class="flex items-center gap-3 mb-3">
              <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-highlight">
                <svg class="w-4 h-4 text-heading" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M3 18v-6a9 9 0 0 1 18 0v6"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3z"/>
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
                </svg>
              </div>
              <p class="text-heading font-semibold text-sm">Audiobook available</p>
            </div>
            <audio
              controls
              :src="book.audio_url"
              class="w-full"
              style="accent-color:rgb(var(--heading));"
            >
              Your browser does not support the audio element.
            </audio>
          </div>

          <!-- PDF Viewer -->
          <div v-if="currentPdfUrl" class="athar-card p-0 overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-divider">
              <span class="text-heading text-sm font-semibold truncate">
                {{ isMultiVolume ? (currentVolume?.title || `Volume ${currentVolume?.number}`) : 'PDF Preview' }}
              </span>
            </div>

            <!-- iframe — hidden on mobile (too small), button shown instead.
                 :key forces a reload when switching volumes. -->
            <iframe
              :key="currentPdfUrl"
              :src="currentPdfUrl + '#toolbar=1&navpanes=0'"
              class="hidden sm:block w-full bg-panel"
              style="height:80vh;"
              frameborder="0"
              title="PDF Preview"
            ></iframe>

            <!-- Mobile: open-in-browser button instead of iframe -->
            <div class="sm:hidden py-12 text-center px-6">
              <p class="text-body text-sm mb-4">PDF preview works best on desktop.<br>Tap below to open on your phone.</p>
              <a :href="currentPdfUrl" target="_blank" rel="noopener noreferrer"
                 class="athar-btn-secondary">
                Open PDF
              </a>
            </div>
          </div>

          <!-- No PDF state -->
          <div v-else class="athar-card py-12 text-center">
            <p class="text-body text-sm">No PDF available for this book yet.</p>
          </div>

        </div>
      </div>
    </template>

  </PageShell>
</template>

<script setup>
import { ref, computed, watch, onMounted, onServerPrefetch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { libraryApi } from '@/api/library'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import BrandCover from '@/components/common/BrandCover.vue'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const route = useRoute()
const router = useRouter()
const ssr = useSsrDataStore()

const ssrKey = `book:${route.params.slug}`
const book        = ref(ssr.get(ssrKey))
const loading     = ref(book.value == null)
const error       = ref('')
const descExpanded = ref(false)

// Real cover that failed to load → branded fallback. Keyed by URL so a
// different book on the same route never inherits the failure.
const brokenCoverUrl = ref('')
const coverBroken = computed(() => !!book.value?.cover_url && brokenCoverUrl.value === book.value.cover_url)

// ── Volumes ──────────────────────────────────────────────────────────────
// The detail API always returns a `volumes` array (≥1 item when a PDF exists;
// legacy single-PDF books get one synthesized volume). The reader picks one.
const volumes        = computed(() => book.value?.volumes || [])
const isMultiVolume  = computed(() => volumes.value.length > 1)
const selectedIndex  = ref(0)
const currentVolume  = computed(() => volumes.value[selectedIndex.value] || null)
const currentPdfUrl  = computed(() => currentVolume.value?.pdf_url || '')
const displayPageCount = computed(() => currentVolume.value?.page_count || book.value?.page_count || 0)
const displaySizeMb    = computed(() => currentVolume.value?.file_size_mb || book.value?.file_size_mb || 0)
const infoLine = computed(() => {
  const parts = []
  if (displayPageCount.value) parts.push(`${displayPageCount.value} pages`)
  if (displaySizeMb.value) parts.push(`${displaySizeMb.value.toFixed(1)} MB`)
  if (book.value?.language) parts.push(book.value.language.toUpperCase())
  return parts.join(' · ')
})

function syncVolumeFromQuery() {
  const n = parseInt(route.query.vol, 10)
  selectedIndex.value = n >= 1 && n <= volumes.value.length ? n - 1 : 0
}

function selectVolume(i) {
  selectedIndex.value = i
  router.replace({ query: { ...route.query, vol: i + 1 } })
}

// Resync the selected volume whenever the book (re)loads.
watch(book, () => { if (book.value) syncVolumeFromQuery() }, { immediate: true })

// useSeo wraps useHead, which must run synchronously in setup (not inside
// onMounted/after await). Reactive getter: tags fill in once the book loads.
useSeo(() => {
  const b = book.value
  if (!b) return {}
  const url = `${SEO_ORIGIN}/library/${b.slug}`
  const desc = b.description?.slice(0, 160) || 'Read this Islamic book on Athar Al \'Ilm.'
  return {
    title: b.title,
    description: desc,
    url,
    image: b.cover_url || undefined,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Book',
      name: b.title,
      author: b.author ? { '@type': 'Person', name: b.author } : undefined,
      description: desc,
      url,
      inLanguage: b.language || undefined,
      numberOfPages: b.page_count || undefined,
      publisher: { '@type': 'Organization', name: 'Athar Al \'Ilm', url: SEO_ORIGIN },
    },
  }
})

// Prerender the book so its content + SEO meta land in the static HTML.
onServerPrefetch(async () => {
  try {
    book.value = await libraryApi.getBook(route.params.slug)
    ssr.set(ssrKey, book.value)
  } catch {
    /* leave empty; client surfaces the error */
  } finally {
    loading.value = false
  }
})

onMounted(async () => {
  // Books aren't personalized — if it's already prerendered/hydrated, don't refetch.
  if (book.value) return
  try {
    book.value = await libraryApi.getBook(route.params.slug)
  } catch (e) {
    error.value = e.response?.status === 404 ? 'Book not found.' : 'Failed to load book.'
  } finally {
    loading.value = false
  }
})
</script>
