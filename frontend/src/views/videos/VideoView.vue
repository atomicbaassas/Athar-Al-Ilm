<template>
  <!-- Pattern: Detail / Record -->
  <PageShell width="detail">

    <!-- ── Loading ───────────────────────────────────────────────────── -->
    <div v-if="loading" class="animate-pulse space-y-4">
      <div class="aspect-video rounded-2xl bg-panel"></div>
      <div class="h-6 bg-panel rounded-xl w-2/3"></div>
      <div class="h-4 bg-panel rounded-xl w-1/3"></div>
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
    <template v-else-if="video">
      <PageHeader :title="video.title">
        <template #actions>
          <a
            :href="`https://www.youtube.com/watch?v=${video.id}`"
            target="_blank"
            rel="noopener noreferrer"
            class="athar-btn-secondary"
          >
            Watch on YouTube
          </a>
        </template>
        <template #meta>
          <p class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-body">
            <span>{{ video.channel_title }}</span>
            <span v-if="video.published_at">{{ formatDate(video.published_at, { month: 'long' }) }}</span>
            <span v-if="video.view_count !== '0'">{{ Number(video.view_count).toLocaleString() }} views</span>
          </p>
        </template>
      </PageHeader>

      <div class="space-y-8">
        <!-- Embed -->
        <div class="aspect-video overflow-hidden rounded-2xl border border-divider bg-panel">
          <iframe
            :src="video.embed_url"
            class="w-full h-full"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            :title="video.title"
          ></iframe>
        </div>

        <!-- Description -->
        <div v-if="video.description" class="athar-card">
          <h2 class="text-sm font-semibold text-heading mb-3">Description</h2>
          <p
            class="text-body text-sm leading-relaxed whitespace-pre-line"
            :class="descExpanded ? '' : 'line-clamp-6'"
          >{{ video.description }}</p>
          <button
            v-if="video.description.length > 400"
            type="button"
            @click="descExpanded = !descExpanded"
            class="inline-flex min-h-11 items-center text-heading text-sm font-semibold hover:underline"
          >
            {{ descExpanded ? 'Show less' : 'Show more' }}
          </button>
        </div>
      </div>
    </template>

  </PageShell>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { videosApi } from '@/api/videos'
import { useSeo } from '@/composables/useSeo'
import { formatDate } from '@/utils/datetime'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const route       = useRoute()
const video       = ref(null)
const loading     = ref(true)
const error       = ref('')
const descExpanded = ref(false)

// useSeo wraps useHead, which must run synchronously in setup (not inside
// loadVideo/after await). Reactive getter: tags fill in once the video loads.
useSeo(() => {
  const v = video.value
  if (!v) return {}
  return {
    title: `${v.title} — Athar Al 'Ilm Videos`,
    description: v.description?.slice(0, 160) || 'Watch this Islamic video on Athar Al \'Ilm.',
  }
})

async function loadVideo(id) {
  loading.value  = true
  error.value    = ''
  video.value    = null
  descExpanded.value = false
  try {
    video.value = await videosApi.getVideo(id)
  } catch (e) {
    error.value = e.response?.status === 404 ? 'Video not found.' : 'Failed to load video.'
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, id => { if (id) loadVideo(id) })
onMounted(() => loadVideo(route.params.id))
</script>
