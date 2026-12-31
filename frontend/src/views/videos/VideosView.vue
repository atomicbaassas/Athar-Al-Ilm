<template>
  <!-- Pattern: List / Index -->
  <PageHeader
    title="From Our Channel"
    description="Lectures, lessons, and talks — all in one place."
  />
  <PageShell>

    <AtharLoader v-if="loading && videos.length === 0" label="Loading videos" />

    <!-- Error -->
    <div v-else-if="error"
         role="alert"
         class="rounded-[14px] border border-danger/40 bg-danger-bg px-6 py-4 text-danger">
      {{ error }}
    </div>

    <EmptyState
      v-else-if="notConfigured || videos.length === 0"
      title="No videos yet"
      description="Channel lectures will appear here once they are published."
    >
      <template #action>
        <RouterLink to="/learn" class="athar-btn-main">
          Start learning
        </RouterLink>
      </template>
    </EmptyState>

    <!-- Grid -->
    <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <RouterLink
        v-for="video in videos"
        :key="video.id"
        :to="{ name: 'video', params: { id: video.id } }"
        class="athar-card group flex h-full flex-col overflow-hidden p-0 transition-colors hover:border-field sm:p-0"
      >
        <!-- Thumbnail -->
        <div class="relative aspect-video overflow-hidden bg-panel">
          <img
            v-if="video.thumbnail"
            :src="video.thumbnail"
            :alt="video.title"
            class="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-[1.02]"
            loading="lazy"
          />
          <div v-else class="w-full h-full flex items-center justify-center">
            <svg class="w-10 h-10 text-faint" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
            </svg>
          </div>
        </div>

        <!-- Info -->
        <div class="flex flex-1 flex-col gap-2 p-4">
          <h3 class="line-clamp-2 text-[19px] font-medium leading-snug text-heading" dir="auto">
            {{ video.title }}
          </h3>
          <p v-if="video.description"
             class="line-clamp-2 text-[15px] leading-relaxed text-body" dir="auto">
            {{ video.description }}
          </p>
          <p class="mt-auto pt-1 text-sm text-quiet">{{ formatDate(video.published_at) }}</p>
        </div>
      </RouterLink>
    </div>

    <!-- Load more -->
    <div v-if="nextPageToken && !loading" class="mt-6 flex justify-center">
      <button
        type="button"
        @click="loadMore"
        class="athar-btn-secondary"
      >
        Load more videos
      </button>
    </div>

    <AtharLoader v-if="loading && videos.length > 0" label="Loading more videos" />
  </PageShell>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { videosApi } from '@/api/videos'
import { useSeo } from '@/composables/useSeo'
import { formatDate } from '@/utils/datetime'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

useSeo({
  title: 'Videos — Athar Al \'Ilm',
  description: 'Watch Islamic lectures, lessons, and talks from our YouTube channel.',
})

const videos        = ref([])
const loading       = ref(true)
const error         = ref('')
const notConfigured = ref(false)
const nextPageToken = ref(null)

async function fetchPage(pageToken = '') {
  loading.value = true
  error.value   = ''
  try {
    const data = await videosApi.getVideos(pageToken)
    if (pageToken) {
      videos.value.push(...data.results)
    } else {
      videos.value = data.results
    }
    nextPageToken.value = data.next_page_token || null
  } catch (e) {
    if (e.response?.status === 503) {
      notConfigured.value = true
    } else {
      error.value = 'Failed to load videos. Please try again later.'
    }
  } finally {
    loading.value = false
  }
}

function loadMore() {
  if (nextPageToken.value) fetchPage(nextPageToken.value)
}

onMounted(() => fetchPage())
</script>
