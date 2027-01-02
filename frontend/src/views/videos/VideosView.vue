<template>
  <!-- Pattern: List / Index -->
  <PageHeader
    :title="t('title')"
    :description="t('description')"
  />
  <PageShell>

    <AtharLoader v-if="loading && videos.length === 0" :label="t('loading')" />

    <!-- Error -->
    <div v-else-if="error"
         role="alert"
         class="rounded-card border border-danger/40 bg-danger-bg px-6 py-4 text-danger">
      {{ error }}
    </div>

    <EmptyState
      v-else-if="notConfigured || videos.length === 0"
      :title="t('emptyTitle')"
      :description="t('emptyDescription')"
    >
      <template #action>
        <RouterLink to="/learn" class="athar-btn-main">
          {{ t('startLearning') }}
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
            <i class="pi pi-youtube text-4xl text-faint" aria-hidden="true" />
          </div>
        </div>

        <!-- Info -->
        <div class="flex flex-1 flex-col gap-2 p-4">
          <h3 class="line-clamp-2 text-lg font-medium leading-snug text-heading" dir="auto">
            {{ video.title }}
          </h3>
          <p v-if="video.description"
             class="line-clamp-2 text-sm leading-relaxed text-body" dir="auto">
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
        {{ t('loadMore') }}
      </button>
    </div>

    <AtharLoader v-if="loading && videos.length > 0" :label="t('loadingMore')" />
  </PageShell>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { videosApi } from '@/api/videos'
import { useSeo } from '@/composables/useSeo'
import { formatDate } from '@/utils/datetime'
import { useI18n } from 'vue-i18n'
import messages from '@/i18n/pages/videos.json'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

const { t, locale } = useI18n({ messages })

useSeo(() => ({
  title: t('seoTitle'),
  description: t('seoDescription'),
}))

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
      error.value = t('loadListError')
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
