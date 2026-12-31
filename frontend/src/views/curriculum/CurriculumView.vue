<template>
  <!-- Pattern: List / Index -->
  <PageShell width="list">
    <PageHeader :title="headerTitle" :description="headerDescription" />

    <ResumeCard class="mb-8" />

    <!-- Category tabs: only when there is more than one category, one scrolling line -->
    <div
      v-if="showCategoryTabs"
      class="mb-4 flex min-w-0 items-center gap-2 overflow-x-auto whitespace-nowrap py-1 -my-1 px-1 -mx-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <button
        v-for="cat in categoryTabs"
        :key="cat.slug"
        type="button"
        :aria-pressed="activeCategory === cat.slug ? 'true' : 'false'"
        @click="activeCategory = cat.slug"
        :class="activeCategory === cat.slug
          ? 'bg-brand text-white border-brand'
          : 'bg-white text-gray-600 border-gray-200 hover:border-brand/30 hover:text-brand'"
        class="inline-flex shrink-0 items-center gap-1.5 min-h-11 text-sm font-medium px-4 rounded-xl border transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <img
          v-if="cat.icon_url && features.isEnabled('learn_page_media')"
          :src="cat.icon_url"
          class="w-4 h-4 rounded-sm object-cover shrink-0"
          :class="activeCategory === cat.slug ? 'invert' : ''"
          alt=""
        />
        {{ cat.title }}
      </button>
    </div>

    <!-- Toolbar: search + one Filters control -->
    <div class="mb-4 flex min-w-0 items-center gap-2">
      <div class="relative min-w-0 flex-1">
        <span class="absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none">
          <Search class="w-4 h-4 text-gray-500 shrink-0" aria-hidden="true" />
        </span>
        <input
          v-model="searchQuery"
          type="search"
          :aria-label="t('curriculum.searchLabel')"
          :placeholder="t('curriculum.searchPlaceholder')"
          class="w-full min-h-11 ps-9 text-sm bg-white border border-gray-200 rounded-xl
                 focus:outline-none focus:ring-2 focus:ring-brand/10 focus:border-brand/50
                 placeholder-gray-500 transition-colors"
          :class="searchQuery ? 'pe-11' : 'pe-3'"
        />
        <button
          v-if="searchQuery"
          type="button"
          :aria-label="t('curriculum.clearSearch')"
          @click="searchQuery = ''"
          class="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 flex items-center justify-center
                 text-gray-500 hover:text-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded-xl"
        >
          <X class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <div ref="filterRoot" class="relative shrink-0" @keydown.esc="closeFilters(true)" @focusout="onFilterFocusOut">
        <button
          ref="filterButton"
          type="button"
          aria-controls="learn-filters"
          :aria-expanded="filterOpen ? 'true' : 'false'"
          @click="filterOpen = !filterOpen"
          :class="activeFilterCount ? 'border-brand/40 text-brand' : 'border-gray-200 text-gray-700'"
          class="inline-flex min-h-11 items-center gap-2 px-3.5 rounded-xl border bg-white text-sm font-semibold hover:border-brand/30 hover:text-brand transition-colors touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Filter class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{{ t('curriculum.filters') }}</span>
          <span v-if="activeFilterCount" class="tabular-nums">{{ activeFilterCount }}</span>
        </button>

        <div
          v-if="filterOpen"
          id="learn-filters"
          role="dialog"
          :aria-label="t('curriculum.filters')"
          class="absolute end-0 top-full z-20 mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg"
        >
          <div>
            <label for="learn-sort" class="mb-1.5 block text-sm font-medium text-gray-700">{{ t('curriculum.sortLabel') }}</label>
            <select id="learn-sort" v-model="sortOrder" class="athar-control text-sm">
              <option value="default">{{ t('curriculum.sortDefault') }}</option>
              <option value="az">{{ t('curriculum.sortAZ') }}</option>
              <option value="za">{{ t('curriculum.sortZA') }}</option>
            </select>
          </div>

          <div v-if="activeCategory !== 'all' && levelOptions.length">
            <label for="learn-level" class="mb-1.5 block text-sm font-medium text-gray-700">{{ t('curriculum.levelLabel') }}</label>
            <select id="learn-level" v-model="activeLevel" class="athar-control text-sm">
              <option value="">{{ t('curriculum.allLevels') }}</option>
              <option v-for="lvl in levelOptions" :key="lvl.slug" :value="lvl.slug">{{ lvl.name }}</option>
            </select>
          </div>

          <div v-if="auth.isLoggedIn">
            <label for="learn-enrolment" class="mb-1.5 block text-sm font-medium text-gray-700">{{ t('curriculum.enrolmentLabel') }}</label>
            <select id="learn-enrolment" v-model="filterMode" class="athar-control text-sm">
              <option v-for="f in filterOptions" :key="f.value" :value="f.value">{{ f.label }}</option>
            </select>
          </div>

          <div v-if="activeFilterCount || sortOrder !== 'default'" class="flex justify-end">
            <button
              type="button"
              class="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-brand hover:underline touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded-lg"
              @click="resetFilters"
            >
              {{ t('curriculum.resetFilters') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loading" class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in 3" :key="n" class="h-36 rounded-2xl bg-gray-100 animate-pulse" />
    </div>

    <!-- Error -->
    <div
      v-else-if="error"
      role="alert"
      class="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl text-sm"
    >
      {{ error }}
    </div>

    <!-- No tracks at all -->
    <EmptyState
      v-else-if="tracks.length === 0"
      :title="t('curriculum.emptyTitle')"
      :description="t('curriculum.empty')"
    >
      <template #action>
        <RouterLink
          to="/quran"
          class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors"
        >
          {{ t('curriculum.emptyCta') }}
        </RouterLink>
      </template>
    </EmptyState>

    <!-- No results from search/filter -->
    <EmptyState
      v-else-if="displayedTracks.length === 0"
      :title="t('curriculum.noResults')"
      :description="t('curriculum.noResultsHint')"
      :clear-label="t('curriculum.clearFilters')"
      @clear="clearFilters"
    />

    <!-- Track cards: the whole card is the link -->
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="track in displayedTracks"
        :key="track.id"
        :to="{ name: 'track', params: { trackSlug: track.slug } }"
        class="athar-card group flex h-full flex-col overflow-hidden p-0 transition-colors hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <img
          v-if="track.thumbnail_url"
          :src="track.thumbnail_url"
          alt=""
          class="h-32 w-full object-cover"
        />
        <div v-else class="h-28 shrink-0">
          <BrandCover :seed="track.slug" :icon="iconFor(track)" />
        </div>

        <div class="flex flex-1 flex-col gap-3 p-4 sm:p-5">
          <div class="min-w-0">
            <p v-if="track.is_beta" class="text-xs font-semibold text-amber-900">{{ t('curriculum.beta') }}</p>
            <h2 class="text-base font-semibold leading-snug text-gray-900 group-hover:text-brand transition-colors line-clamp-2">
              {{ track.title }}
            </h2>
            <p v-if="stripSiteBrand(track.description)" class="mt-1 text-sm text-gray-500 line-clamp-2">
              {{ stripSiteBrand(track.description) }}
            </p>
          </div>

          <div v-if="auth.isLoggedIn && trackPercent(track.slug) > 0" class="mt-auto flex items-center gap-3">
            <ProgressBar class="min-w-0 flex-1" :value="trackPercent(track.slug)" :label="t('curriculum.progressLabel')" />
            <span class="shrink-0 text-xs tabular-nums font-medium text-gray-600">{{ trackPercent(track.slug) }}%</span>
          </div>
        </div>
      </RouterLink>
    </div>
  </PageShell>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, onServerPrefetch } from 'vue'
import { useI18n } from 'vue-i18n'
import { Filter, Search, X } from '@lucide/vue'
import { curriculumApi } from '@/api/curriculum'
import { useAuthStore } from '@/stores/auth'
import { useProgressStore } from '@/stores/progress'
import { useSsrDataStore } from '@/stores/ssrData'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { useFeaturesStore } from '@/stores/features'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import BrandCover from '@/components/common/BrandCover.vue'
import ResumeCard from '@/components/audio/ResumeCard.vue'
import { stripSiteBrand } from '@/utils/stripSiteBrand'
import { iconForCurriculum } from './curriculumIcons'

const { t } = useI18n()
const auth = useAuthStore()
const progress = useProgressStore()
const ssr = useSsrDataStore()
const features = useFeaturesStore()

const ssrKey = 'tracks'
const tracks = ref(ssr.get(ssrKey) ?? [])
const loading = ref(ssr.get(ssrKey) == null)
const error = ref('')

// Admin-set page copy overrides the default title and subtitle when media is enabled.
const bannerSsrKey = 'learnBanner'
const bannerCache = ssr.get(bannerSsrKey) ?? {}
const bannerTitle = ref(bannerCache.banner_title ?? '')
const bannerSubtitle = ref(bannerCache.banner_subtitle ?? '')

const headerTitle = computed(() =>
  features.isEnabled('learn_page_media') && bannerTitle.value ? bannerTitle.value : t('curriculum.title'))
const headerDescription = computed(() =>
  features.isEnabled('learn_page_media') && bannerSubtitle.value ? bannerSubtitle.value : t('curriculum.subtitle'))

function applyBannerSettings(s) {
  bannerTitle.value = s.banner_title || ''
  bannerSubtitle.value = s.banner_subtitle || ''
}

// Prerender the track list so /learn ships the full grid + ItemList JSON-LD.
onServerPrefetch(async () => {
  try {
    tracks.value = await curriculumApi.getTracks()
    ssr.set(ssrKey, tracks.value)
  } catch {
    /* leave empty; client surfaces the error */
  } finally {
    loading.value = false
  }
  try {
    const s = await curriculumApi.getLearnSettings()
    applyBannerSettings(s)
    ssr.set(bannerSsrKey, s)
  } catch {
    /* page copy is optional — never let it affect the tracks grid */
  }
})

useSeo(() => ({
  title: 'Learning Tracks',
  description: 'Browse Athar Al \'Ilm’s structured Islamic learning tracks — scholar-verified curriculum from beginner to advanced, free forever.',
  url: `${SEO_ORIGIN}/learn`,
  jsonLd: tracks.value.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Athar Al \'Ilm Learning Tracks',
        itemListElement: tracks.value.map((tr, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: tr.title,
          url: `${SEO_ORIGIN}/learn/${tr.slug}`,
          item: tr.description
            ? {
                '@type': 'Course',
                name: tr.title,
                description: stripSiteBrand(tr.description),
                url: `${SEO_ORIGIN}/learn/${tr.slug}`,
                provider: { '@type': 'Organization', name: 'Athar Al \'Ilm', url: SEO_ORIGIN },
              }
            : undefined,
        })),
      }
    : undefined,
}))

const searchQuery = ref('')
const sortOrder = ref('default')  // 'default' | 'az' | 'za'
const filterMode = ref('all')     // 'all' | 'enrolled' | 'not-enrolled'
const activeCategory = ref('all') // 'all' | category slug
const activeLevel = ref('')       // '' (any level) | level slug, scoped to activeCategory

const filterOpen = ref(false)
const filterRoot = ref(null)
const filterButton = ref(null)

const filterOptions = computed(() => [
  { value: 'all',          label: t('curriculum.filterAll') },
  { value: 'enrolled',     label: t('curriculum.filterEnrolled') },
  { value: 'not-enrolled', label: t('curriculum.filterNotEnrolled') },
])

// Tabs are derived from the tracks actually returned — a category with no
// published tracks never gets a stray tab, and no separate API call is needed.
const categoryTabs = computed(() => {
  const seen = new Map()
  for (const track of tracks.value) {
    if (track.category && !seen.has(track.category.slug)) {
      seen.set(track.category.slug, { title: track.category.title, icon_url: track.category.icon_url || '' })
    }
  }
  return [
    { slug: 'all', title: t('curriculum.allTracks'), icon_url: '' },
    ...[...seen.entries()].map(([slug, v]) => ({ slug, title: v.title, icon_url: v.icon_url })),
  ]
})

const showCategoryTabs = computed(() => categoryTabs.value.length > 2)

const levelOptions = computed(() => {
  if (activeCategory.value === 'all') return []
  const seen = new Map()
  for (const track of tracks.value) {
    if (track.category?.slug === activeCategory.value && track.level && !seen.has(track.level.slug)) {
      seen.set(track.level.slug, track.level.name)
    }
  }
  return [...seen.entries()].map(([slug, name]) => ({ slug, name }))
})

const activeFilterCount = computed(() =>
  (activeLevel.value ? 1 : 0) + (auth.isLoggedIn && filterMode.value !== 'all' ? 1 : 0))

watch(activeCategory, () => { activeLevel.value = '' })

const displayedTracks = computed(() => {
  let result = tracks.value

  if (activeCategory.value !== 'all') {
    result = result.filter(track => track.category?.slug === activeCategory.value)
  }
  if (activeLevel.value) {
    result = result.filter(track => track.level?.slug === activeLevel.value)
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(track =>
      track.title.toLowerCase().includes(q) ||
      stripSiteBrand(track.description || '').toLowerCase().includes(q)
    )
  }

  if (auth.isLoggedIn) {
    if (filterMode.value === 'enrolled')
      result = result.filter(track => progress.isEnrolled(track.slug))
    else if (filterMode.value === 'not-enrolled')
      result = result.filter(track => !progress.isEnrolled(track.slug))
  }

  if (sortOrder.value === 'az') result = [...result].sort((a, b) => a.title.localeCompare(b.title))
  else if (sortOrder.value === 'za') result = [...result].sort((a, b) => b.title.localeCompare(a.title))
  else result = [...result]

  // Completed tracks always sink to the bottom, regardless of sort mode.
  if (auth.isLoggedIn) {
    const incomplete = result.filter(track => !progress.isTrackComplete(track.slug))
    const complete = result.filter(track => progress.isTrackComplete(track.slug))
    result = [...incomplete, ...complete]
  }

  return result
})

function clearFilters() {
  searchQuery.value = ''
  resetFilters()
  activeCategory.value = 'all'
}

function resetFilters() {
  sortOrder.value = 'default'
  filterMode.value = 'all'
  activeLevel.value = ''
}

function closeFilters(restoreFocus = false) {
  filterOpen.value = false
  if (restoreFocus) filterButton.value?.focus()
}

function onFilterFocusOut(e) {
  if (filterOpen.value && e.relatedTarget && !filterRoot.value?.contains(e.relatedTarget)) closeFilters()
}

function onDocumentPointerDown(e) {
  if (filterOpen.value && !filterRoot.value?.contains(e.target)) closeFilters()
}

onMounted(() => document.addEventListener('pointerdown', onDocumentPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerDown))

function trackPercent(slug) {
  return progress.tracksProgress[slug] ?? 0
}

function iconFor(track) {
  return iconForCurriculum(track.slug, track.title)
}

onMounted(async () => {
  try {
    // The prerendered/cached list is always built anonymously, so a track
    // scoped to specific testers (audience: 'selected') is never in it — a
    // logged-in user needs a fresh, authenticated fetch to see their own beta
    // tracks. Anonymous visitors can keep the prerendered list as-is.
    if (!tracks.value.length || auth.isLoggedIn) {
      tracks.value = await curriculumApi.getTracks()
    }
    if (auth.isLoggedIn) {
      await progress.fetchProgress()
      progress.fetchTracksProgress()
    }
  } catch {
    error.value = t('curriculum.loadError')
  } finally {
    loading.value = false
  }

  // Refresh in case the page copy changed since the last static build.
  curriculumApi.getLearnSettings().then(applyBannerSettings).catch(() => {})
})
</script>
