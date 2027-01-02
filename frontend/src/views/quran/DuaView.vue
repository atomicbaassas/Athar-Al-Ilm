<template>
  <!-- Pattern: List / Index -->
  <PageHeader class="quran-band" :title="t('quran.dua.title')">
    <template #tabs>
      <QuranTabs active="dua" />
    </template>
  </PageHeader>
  <PageShell width="reading" class="overflow-x-clip">

    <div class="space-y-8">
      <!-- Hisn Al-Muslim (IslamHouse) — primary full collection -->
      <a
        :href="hisnHref"
        class="athar-card block no-underline transition-colors hover:border-field"
      >
        <p class="mb-2 text-sm font-medium text-body">
          {{ t('quran.dua.hisnBadge') }}
        </p>
        <h2 class="text-2xl font-medium text-heading">{{ t('quran.dua.hisnTitle') }}</h2>
        <p class="mt-1 text-sm text-body">{{ t('quran.dua.hisnAuthor') }}</p>
        <p class="mt-3">{{ t('quran.dua.hisnDesc') }}</p>
        <span class="mt-3 inline-flex items-center gap-2 font-medium text-heading underline underline-offset-4">
          {{ t('quran.dua.openHisn') }}
          <i class="pi pi-arrow-right text-sm rtl:rotate-180" aria-hidden="true" />
        </span>
      </a>

      <section>
        <h2 class="mb-1 text-2xl font-medium text-heading">{{ t('quran.dua.fromQuran') }}</h2>
        <p class="mb-3 text-sm">{{ t('quran.dua.fromQuranNote') }}</p>

        <div class="mb-4 flex flex-wrap gap-2" role="group" :aria-label="t('quran.dua.filterAll')">
          <button
            v-for="cat in categoryOptions"
            :key="cat"
            type="button"
            class="athar-chip d-category-chip"
            :class="activeCategory === cat
              ? 'border-highlight bg-panel text-heading'
              : 'bg-card text-body hover:border-highlight'"
            :aria-pressed="activeCategory === cat"
            @click="activeCategory = cat"
          >
            {{ cat === 'all' ? t('quran.dua.filterAll') : t(`quran.dua.cat.${cat}`) }}
          </button>
        </div>

        <AtharLoader v-if="loading" :label="t('quran.dua.loading')" />
        <div v-else-if="error" class="rounded-control bg-danger-bg px-4 py-3 text-danger">
          {{ error }}
        </div>
        <ul v-else class="space-y-4">
        <li
          v-for="item in filteredResolved"
          :key="item.id"
          class="athar-card"
        >
          <div class="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <p v-if="activeCategory === 'all'" class="mb-1 text-xs text-body">
                {{ t(`quran.dua.cat.${item.category}`) }}
              </p>
              <h3 class="text-lg font-medium text-heading">
                {{ locale === 'ar' ? item.titleAr : item.titleEn }}
              </h3>
            </div>
            <RouterLink
              :to="{ name: 'quran', query: { surah: String(item.chapter), ayah: String(item.verse), tab: 'read' } }"
              class="inline-flex min-h-11 shrink-0 items-center text-base font-medium text-heading underline underline-offset-4"
            >
              {{ t('quran.dua.openInReader') }}
            </RouterLink>
          </div>
          <p
            v-if="item.missing"
            role="alert"
            class="rounded-control bg-danger-bg px-3 py-2 text-danger"
          >
            {{ t('quran.dua.verseMissing') }}
          </p>
          <div v-else class="space-y-3" dir="rtl" lang="ar">
            <p
              v-for="(line, i) in item.lines"
              :key="i"
              class="font-arabic dua-arabic text-heading text-start"
            >
              {{ line.arabic }}
              <span class="ms-2 font-sans text-sm text-body" dir="ltr">{{ item.chapter }}:{{ line.verse }}</span>
            </p>
          </div>
          <p
            v-if="item.lines[0]?.translation"
            class="mt-4 text-base text-body"
            dir="ltr"
            lang="en"
          >
            {{ item.lines.map(l => l.translation).join(' ') }}
          </p>
        </li>
        </ul>
      </section>
    </div>
  </PageShell>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { RouterLink } from 'vue-router'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import QuranTabs from './QuranTabs.vue'
import { quranApi, QURAN_EDITIONS } from '@/api/quran'
import duaCatalog from '@/data/quran-duas.json'

const { t, locale } = useI18n({ useScope: 'global' })

useSeo(() => {
  const title = t('quran.dua.title')
  const description = t('quran.dua.subtitle')
  const url = `${SEO_ORIGIN}/quran/dua`
  return {
    title,
    description,
    url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: title,
          description,
          url,
          inLanguage: ['en', 'ar', 'sw'],
          isPartOf: { '@id': `${SEO_ORIGIN}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Athar Al \'Ilm', item: `${SEO_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: t('quran.title'), item: `${SEO_ORIGIN}/quran` },
            { '@type': 'ListItem', position: 3, name: title, item: url },
          ],
        },
      ],
    },
  }
})

const loading = ref(true)
const error = ref('')
const resolved = ref([])
const activeCategory = ref('all')
const categoryOptions = ['all', 'protection', 'evening', 'knowledge', 'ease', 'trust']
const filteredResolved = computed(() => (
  activeCategory.value === 'all'
    ? resolved.value
    : resolved.value.filter(item => item.category === activeCategory.value)
))

const hisnHref = computed(() => {
  const slug = duaCatalog._meta?.hisn?.slug || 'hisn-al-muslim'
  return `/library/${slug}`
})

function chapterToMap(payload) {
  const map = {}
  for (const row of payload?.chapter || []) {
    map[row.verse] = row.text
  }
  return map
}

onMounted(async () => {
  loading.value = true
  error.value = ''
  try {
    const chapters = [...new Set(duaCatalog.items.map(i => i.chapter))]
    const packs = await Promise.all(
      chapters.map(async (ch) => {
        const [ar, en] = await Promise.all([
          quranApi.getChapter(QURAN_EDITIONS.ar.id, ch),
          quranApi.getChapter(QURAN_EDITIONS.en.id, ch),
        ])
        return { ch, ar: chapterToMap(ar), en: chapterToMap(en) }
      }),
    )
    const byCh = Object.fromEntries(packs.map(p => [p.ch, p]))
    resolved.value = duaCatalog.items.map((item) => {
      const pack = byCh[item.chapter]
      const end = item.verseEnd || item.verse
      const lines = []
      for (let v = item.verse; v <= end; v += 1) {
        lines.push({
          verse: v,
          arabic: pack?.ar[v] || '',
          translation: pack?.en[v] || '',
        })
      }
      const missing = lines.some(line => !line.arabic)
      return { ...item, lines, missing }
    })
  } catch {
    error.value = t('quran.loadError')
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.d-category-chip {
  min-height: 44px;
  min-width: 44px;
}
.dua-arabic {
  font-family: 'Amiri Quran', 'Traditional Arabic', serif;
  font-size: clamp(28px, 3vw, 36px);
  line-height: 2.1;
  text-align: start;
}
</style>
