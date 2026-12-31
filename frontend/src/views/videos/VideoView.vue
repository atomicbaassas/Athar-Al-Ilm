<template>
  <!-- Pattern: Detail / Record -->
  <PageHeader v-if="!loading && !error && video" :title="video.title">
    <template #meta>
      <p class="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
        <span>{{ video.channel_title }}</span>
        <span v-if="video.published_at">{{ formatDate(video.published_at, { month: 'long' }) }}</span>
        <span v-if="video.view_count !== '0'">{{ t('views', { n: Number(video.view_count).toLocaleString(locale) }) }}</span>
      </p>
    </template>
    <template #actions>
      <a
        :href="`https://www.youtube.com/watch?v=${video.id}`"
        target="_blank"
        rel="noopener noreferrer"
        class="athar-btn-secondary"
      >
        {{ t('watchOnYoutube') }}
      </a>
    </template>
  </PageHeader>
  <PageHeader v-else-if="loading" />
  <PageShell width="detail">

    <AtharLoader v-if="loading" :label="t('loadingOne')" />

    <!-- ── Error ─────────────────────────────────────────────────────── -->
    <div
      v-else-if="error"
      role="alert"
      class="rounded-[14px] border border-danger/40 bg-danger-bg px-6 py-4 text-danger"
    >
      {{ error }}
    </div>

    <!-- ── Content ───────────────────────────────────────────────────── -->
    <template v-else-if="video">
      <div class="space-y-8">
        <!-- Embed -->
        <div class="aspect-video overflow-hidden rounded-[14px] border border-divider bg-panel">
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
          <h2 class="mb-3 text-[20px] font-medium text-heading">{{ t('descriptionTitle') }}</h2>
          <p
            class="whitespace-pre-line leading-relaxed text-body" dir="auto"
            :class="descExpanded ? '' : 'line-clamp-6'"
          >{{ video.description }}</p>
          <button
            v-if="video.description.length > 400"
            type="button"
            @click="descExpanded = !descExpanded"
            class="inline-flex min-h-11 items-center font-medium text-heading hover:underline"
          >
            {{ descExpanded ? t('showLess') : t('showMore') }}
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
import { useI18n } from 'vue-i18n'
import messages from '@/i18n/pages/videos.json'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

const { t, locale } = useI18n({ messages })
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
    title: t('videoSeoTitle', { title: v.title }),
    description: v.description?.slice(0, 160) || t('videoSeoDescription'),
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
    error.value = e.response?.status === 404 ? t('notFound') : t('loadError')
  } finally {
    loading.value = false
  }
}

watch(() => route.params.id, id => { if (id) loadVideo(id) })
onMounted(() => loadVideo(route.params.id))
</script>
