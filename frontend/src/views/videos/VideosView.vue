<template>
  <!-- Pattern: List / Index -->
  <PageShell>
    <PageHeader
      title="From Our Channel"
      description="Lectures, lessons, and talks — all in one place."
    />

    <!-- Loading -->
    <div v-if="loading && videos.length === 0"
         class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in 6" :key="n"
           class="athar-card animate-pulse overflow-hidden p-0">
        <div class="aspect-video bg-gray-100"></div>
        <div class="p-4 space-y-2">
          <div class="h-3 bg-gray-100 rounded-full w-full"></div>
          <div class="h-3 bg-gray-100 rounded-full w-3/4"></div>
        </div>
      </div>
    </div>

    <!-- Error -->
    <div v-else-if="error"
         role="alert"
         class="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl text-sm">
      {{ error }}
    </div>

    <EmptyState
      v-else-if="notConfigured || videos.length === 0"
      title="No videos yet"
      description="Channel lectures will appear here once they are published."
    >
      <template #action>
        <RouterLink to="/learn" class="athar-btn-primary">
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
        class="athar-card group flex h-full flex-col overflow-hidden p-0 transition-colors hover:border-brand/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
      >
        <!-- Thumbnail -->
        <div class="relative aspect-video overflow-hidden bg-gray-100">
          <img
            v-if="video.thumbnail"
            :src="video.thumbnail"
            :alt="video.title"
            class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <div v-else class="w-full h-full flex items-center justify-center">
            <Video class="w-10 h-10 text-gray-400 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <!-- Info -->
        <div class="flex flex-1 flex-col gap-2 p-4">
          <h3 class="text-gray-900 text-sm font-semibold leading-snug line-clamp-2 group-hover:text-brand transition-colors duration-200">
            {{ video.title }}
          </h3>
          <p v-if="video.description"
             class="text-gray-500 text-xs leading-relaxed line-clamp-2">
            {{ video.description }}
          </p>
          <p class="mt-auto pt-1 text-xs text-gray-500">{{ formatDate(video.published_at) }}</p>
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

    <!-- Load more skeleton -->
    <div v-if="loading && videos.length > 0"
         class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in 3" :key="n"
           class="athar-card animate-pulse overflow-hidden p-0">
        <div class="aspect-video bg-gray-100"></div>
        <div class="p-4 space-y-2">
          <div class="h-3 bg-gray-100 rounded-full w-full"></div>
          <div class="h-3 bg-gray-100 rounded-full w-3/4"></div>
        </div>
      </div>
    </div>
  </PageShell>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { Video } from '@lucide/vue'
import { videosApi } from '@/api/videos'
import { useSeo } from '@/composables/useSeo'
import { formatDate } from '@/utils/datetime'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'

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
