<!-- What is kept on this device. Its route exists only with downloads switched on. -->
<template>
  <!-- Pattern: List / Index -->
  <PageHeader class="quran-band" :title="t('quran.offline.downloads')">
    <template #tabs>
      <QuranTabs active="downloads" />
    </template>
  </PageHeader>
  <PageShell width="reading" class="overflow-x-clip">
    <AtharLoader v-if="!downloads" class="min-h-[300px]" :label="t('quran.offline.loading')" />
    <EmptyState v-else-if="!downloads.length" :title="t('quran.offline.emptyTitle')" :description="t('quran.offline.emptyText')">
      <template #action>
        <RouterLink to="/quran" class="athar-btn-main">{{ t('quran.offline.openQuran') }}</RouterLink>
      </template>
    </EmptyState>
    <template v-else>
      <p class="mb-3 text-sm">{{ t('quran.offline.total', { size: total }) }}</p>
      <ul class="athar-card divide-y divide-divider !py-0">
        <li v-for="item in rows" :key="`${item.surah}:${item.reciter}`" class="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div class="min-w-0">
            <h2 class="text-xl font-medium text-heading">
              <RouterLink
                :to="{ path: '/quran', query: { surah: String(item.surah), tab: 'read' } }"
                class="inline-flex min-h-11 items-center underline underline-offset-4"
                @click="saveReciterId(item.reciter)"
              >{{ item.surah }}. {{ item.name }}</RouterLink>
            </h2>
            <p class="text-sm">{{ item.reciterName }}</p>
          </div>
          <DownloadControls
            class="shrink-0 sm:w-64"
            compact
            :known="item"
            :surah="item.surah"
            :reciter="item.reciter"
            :name="item.name"
            @change="refresh"
          />
        </li>
      </ul>
    </template>
  </PageShell>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import AtharLoader from '@/components/common/AtharLoader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { getReciterById, quranApi, saveReciterId, surahTitle } from '@/api/quran'
import DownloadControls from './DownloadControls.vue'
import QuranTabs from './QuranTabs.vue'
import { formatSize } from './offlineFormat'

const { t, locale } = useI18n({ useScope: 'global' })

useSeo(() => ({
  title: t('quran.offline.downloads'),
  description: t('quran.subtitle'),
  url: `${SEO_ORIGIN}/quran/downloads`,
}))

/** null until the list is read. */
const downloads = ref(null)
const surahs = ref([])

const total = computed(() => formatSize(downloads.value.reduce((sum, item) => sum + item.bytes, 0), locale.value))
const rows = computed(() => downloads.value.map((item) => {
  const voice = getReciterById(item.reciter)
  const surah = surahs.value.find((s) => s.chapter === item.surah)
  return {
    ...item,
    name: surahTitle(surah, locale.value) || t('quran.offline.surahN', { n: item.surah }),
    reciterName: locale.value === 'ar' ? voice.labelAr : voice.label,
  }
}))

async function refresh() {
  try {
    const { listDownloads } = await import('@/utils/offlineQuran')
    downloads.value = await listDownloads()
  } catch {
    downloads.value = []
  }
}

onMounted(() => {
  refresh()
  // The names are stored with every download; without them the numbers still show.
  quranApi.getInfo().then((info) => { surahs.value = info.chapters || [] }).catch(() => {})
})
</script>
