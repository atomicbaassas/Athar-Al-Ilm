<template>
  <!-- Pattern: List / Index -->
  <PageHeader :title="t('contributors.title')" :description="t('contributors.subtitle')" />
  <PageShell width="detail">
    <div class="space-y-8">
      <section class="athar-card" aria-labelledby="dua-heading">
        <h2 id="dua-heading" class="mb-3 text-[20px] font-medium text-heading">
          {{ t('contributors.duaTitle') }}
        </h2>
        <p class="mb-3 font-arabic text-[26px] leading-loose text-heading sm:text-[30px]" dir="rtl" lang="ar">
          {{ t('contributors.duaArabic') }}
        </p>
        <p class="mb-2 leading-relaxed text-body">
          {{ t('contributors.duaTranslation') }}
        </p>
        <p class="text-sm text-quiet">
          {{ t('contributors.duaSource') }}
        </p>
      </section>

      <ul class="athar-card divide-y divide-divider p-0 sm:p-0">
        <li
          v-for="item in items"
          :key="item.id"
          class="flex gap-4 p-5 sm:p-7"
        >
          <span class="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel text-heading sm:flex" aria-hidden="true">
            <i class="pi pi-user" />
          </span>
          <div class="min-w-0">
            <h3 class="text-[19px] font-medium text-heading">{{ item.name }}</h3>
            <p class="mt-1 leading-relaxed text-body">{{ item.taken }}</p>
            <a
              v-if="item.href"
              :href="item.href"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-2 inline-flex min-h-11 items-center font-medium [overflow-wrap:anywhere] text-heading hover:underline"
            >
              {{ item.linkLabel || item.href }}
            </a>
          </div>
        </li>
      </ul>

      <p class="leading-relaxed text-body">
        {{ t('contributors.mitNote') }}
      </p>
    </div>
  </PageShell>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const { t } = useI18n({ useScope: 'global' })

useSeo(() => {
  const title = t('contributors.title')
  const description = t('contributors.subtitle')
  const url = `${SEO_ORIGIN}/contributors`
  return {
    title,
    description,
    url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'AboutPage',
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
            { '@type': 'ListItem', position: 2, name: title, item: url },
          ],
        },
      ],
    },
  }
})

const items = computed(() => [
  {
    id: 'tadabbur',
    name: t('contributors.items.tadabbur.name'),
    taken: t('contributors.items.tadabbur.taken'),
    href: 'https://github.com/mohhomadfarman/Tadabbur',
    linkLabel: 'github.com/mohhomadfarman/Tadabbur',
  },
  {
    id: 'quranapi',
    name: t('contributors.items.quranapi.name'),
    taken: t('contributors.items.quranapi.taken'),
    href: 'https://github.com/fawazahmed0/quran-api',
    linkLabel: 'github.com/fawazahmed0/quran-api',
  },
  {
    id: 'everyayah',
    name: t('contributors.items.everyayah.name'),
    taken: t('contributors.items.everyayah.taken'),
    href: 'https://everyayah.com/',
    linkLabel: 'everyayah.com',
  },
  {
    id: 'qurancom',
    name: t('contributors.items.qurancom.name'),
    taken: t('contributors.items.qurancom.taken'),
    href: 'https://api-docs.quran.com/',
    linkLabel: 'api-docs.quran.com',
  },
  {
    id: 'quranfi',
    name: t('contributors.items.quranfi.name'),
    taken: t('contributors.items.quranfi.taken'),
    href: 'https://github.com/Quranfi-Project/quranfi-web',
    linkLabel: 'Quranfi-Project/quranfi-web',
  },
  {
    id: 'ibnuh',
    name: t('contributors.items.ibnuh.name'),
    taken: t('contributors.items.ibnuh.taken'),
    href: 'https://github.com/ibnuh/quran',
    linkLabel: 'ibnuh/quran',
  },
  {
    id: 'adhan',
    name: t('contributors.items.adhan.name'),
    taken: t('contributors.items.adhan.taken'),
    href: 'https://github.com/batoulapps/adhan-js',
    linkLabel: 'batoulapps/adhan-js',
  },
  {
    id: 'islamhouse',
    name: t('contributors.items.islamhouse.name'),
    taken: t('contributors.items.islamhouse.taken'),
    href: 'https://islamhouse.com/',
    linkLabel: 'islamhouse.com',
  },
  {
    id: 'quranenc',
    name: t('contributors.items.quranenc.name'),
    taken: t('contributors.items.quranenc.taken'),
    href: 'https://quranenc.com/',
    linkLabel: 'quranenc.com',
  },
  {
    id: 'betterdesign',
    name: t('contributors.items.betterdesign.name'),
    taken: t('contributors.items.betterdesign.taken'),
    href: 'https://www.better.design/',
    linkLabel: 'better.design',
  },
])
</script>
