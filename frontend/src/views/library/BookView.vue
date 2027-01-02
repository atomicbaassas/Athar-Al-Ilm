<template>
  <!-- Pattern: Detail / Record -->
  <PageHeader v-if="!loading && !error && book" :title="book.title" :description="book.author || t('library.unknownAuthor')" />
  <PageHeader v-else-if="loading" />
  <PageShell width="detail">

    <AtharLoader v-if="loading" :label="t('library.opening')" />

    <!-- ── Error ─────────────────────────────────────────────────────── -->
    <div
      v-else-if="error"
      role="alert"
      class="rounded-card border border-danger/40 bg-danger-bg px-6 py-4 text-danger"
    >
      {{ error }}
    </div>

    <!-- ── Content ───────────────────────────────────────────────────── -->
    <template v-else-if="book">
      <!-- Desktop: viewer left, info right | Mobile: info first, then viewer -->
      <div class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">

        <!-- ── Info panel ─────────────────────────────────────────── -->
        <div class="order-1 lg:order-2 space-y-4">
          <div class="athar-card">
            <div class="mx-auto mb-4 aspect-[3/4] max-w-[220px] overflow-hidden rounded-e-card rounded-s-control bg-panel">
              <img v-if="book.cover_url && !coverBroken" :src="book.cover_url" :alt="book.title"
                   class="w-full h-full object-cover" @error="brokenCoverUrl = book.cover_url" />
              <BrandCover v-else :seed="book.slug || String(book.id)" :title="book.title" icon="pi-book" />
            </div>

            <p v-if="book.category" class="mb-2 font-medium text-heading">
              {{ book.category }}
            </p>

            <p v-if="infoLine" class="mb-4 text-body">{{ infoLine }}</p>

            <!-- Volume selector (multi-volume books) -->
            <div v-if="isMultiVolume" class="mb-4">
              <p class="mb-2 font-medium text-heading">{{ t('library.volumes', { n: volumes.length }) }}</p>
              <div class="space-y-2 max-h-72 overflow-y-auto">
                <button
                  v-for="(vol, i) in volumes"
                  :key="i"
                  type="button"
                  @click="selectVolume(i)"
                  class="flex min-h-11 w-full items-center gap-3 rounded-control border px-3 py-2 text-start transition-colors"
                  :class="i === selectedIndex
                    ? 'border-highlight bg-highlight text-on-highlight'
                    : 'border-divider text-heading hover:border-field'"
                >
                  <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-sm font-medium"
                        :class="i === selectedIndex ? 'bg-navy text-on-navy' : 'bg-panel text-body'">
                    {{ vol.number }}
                  </span>
                  <span class="min-w-0 flex-1">
                    <span class="block truncate font-medium">
                      {{ vol.title || t('library.volume', { n: vol.number }) }}
                    </span>
                    <span v-if="vol.page_count" class="block text-sm">{{ t('library.pages', { n: vol.page_count }) }}</span>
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
                 class="athar-btn-main w-full"
              >
                {{ isMultiVolume ? t('library.downloadVolume', { n: currentVolume?.number }) : t('library.download') }}
              </a>
              <a v-if="currentPdfUrl"
                 :href="currentPdfUrl"
                 target="_blank"
                 rel="noopener noreferrer"
                 class="athar-btn-secondary w-full"
              >
                {{ t('library.newTab') }}
              </a>
            </div>
          </div>

          <!-- Description -->
          <div v-if="book.description" class="athar-card">
            <h2 class="mb-3 text-xl font-medium text-heading">{{ t('library.about') }}</h2>
            <p class="leading-relaxed text-body"
               :class="descExpanded ? '' : 'line-clamp-4'">
              {{ book.description }}
            </p>
            <button v-if="book.description.length > 200"
                    type="button"
                    @click="descExpanded = !descExpanded"
                    class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
              {{ descExpanded ? t('library.less') : t('library.more') }}
            </button>
          </div>

          <!-- Tags -->
          <p v-if="book.tags?.length" class="text-sm leading-relaxed text-body">
            <span v-for="tag in book.tags" :key="tag" class="me-2">#{{ tag }}</span>
          </p>
        </div>

        <!-- ── PDF / Audio viewer ──────────────────────────────────── -->
        <div class="order-2 lg:order-1 space-y-4 min-w-0">

          <!-- Audio player -->
          <div v-if="book.audio_url" class="athar-card border-band bg-band text-on-band">
            <div class="flex items-center gap-3 mb-3">
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight" aria-hidden="true">
                <i class="pi pi-headphones" />
              </span>
              <p class="font-medium text-white">{{ t('library.audiobook') }}</p>
            </div>
            <audio
              controls
              :src="book.audio_url"
              class="w-full"
              style="accent-color:rgb(var(--highlight));"
            >
              {{ t('library.noAudio') }}
            </audio>
          </div>

          <!-- PDF Viewer -->
          <div v-if="currentPdfUrl" class="athar-card p-0 overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-4 py-3 border-b border-divider">
              <span class="truncate font-medium text-heading">
                {{ isMultiVolume ? (currentVolume?.title || t('library.volume', { n: currentVolume?.number })) : t('library.preview') }}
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
              :title="t('library.preview')"
            ></iframe>

            <!-- Mobile: open-in-browser button instead of iframe -->
            <div class="sm:hidden py-12 text-center px-6">
              <p class="mb-4 text-body">{{ t('library.phoneHint') }}</p>
              <a :href="currentPdfUrl" target="_blank" rel="noopener noreferrer"
                 class="athar-btn-secondary">
                {{ t('library.openPdf') }}
              </a>
            </div>
          </div>

          <!-- No PDF state -->
          <div v-else class="athar-card py-12 text-center">
            <p class="text-body">{{ t('library.noPdf') }}</p>
          </div>

        </div>
      </div>
    </template>

  </PageShell>
</template>

<script setup>
import { ref, computed, watch, onMounted, onServerPrefetch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { libraryApi } from '@/api/library'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import BrandCover from '@/components/common/BrandCover.vue'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

const route = useRoute()
const router = useRouter()
const ssr = useSsrDataStore()
const { t } = useI18n()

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
  if (displayPageCount.value) parts.push(t('library.pages', { n: displayPageCount.value }))
  if (displaySizeMb.value) parts.push(t('library.megabytes', { n: displaySizeMb.value.toFixed(1) }))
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
    error.value = e.response?.status === 404 ? t('library.notFound') : t('library.bookError')
  } finally {
    loading.value = false
  }
})
</script>
