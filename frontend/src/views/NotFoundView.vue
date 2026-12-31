<template>
  <!-- Pattern: Marketing — utility -->
  <PageShell width="reading" class="text-center">
    <div class="mx-auto mb-5 w-12 h-12 rounded-xl bg-panel text-heading flex items-center justify-center">
      <i class="pi pi-compass text-xl" aria-hidden="true" />
    </div>
    <h1 class="text-3xl font-semibold text-heading tracking-tight">Page not found</h1>
    <p class="mt-3 text-body font-arabic" lang="ar" dir="rtl">الصفحة غير موجودة</p>
    <p class="mt-1 text-body" lang="sw">Ukurasa haujapatikana</p>
    <RouterLink
      to="/"
      class="inline-flex items-center justify-center gap-2 min-h-11 mt-8 px-5 rounded-xl bg-navy text-on-navy text-sm font-semibold hover:bg-navy/90 transition-colors"
    >
      <i class="pi pi-home text-sm" aria-hidden="true" />
      Athar Al 'Ilm
    </RouterLink>
  </PageShell>
</template>

<script setup>
import { useRoute, RouterLink } from 'vue-router'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'

const route = useRoute()

useSeo(() => ({
  title: 'Page not found',
  description: 'This address is not a page on Athar Al \'Ilm.',
  url: `${SEO_ORIGIN}${route.path}`,
  noindex: true,
}))
</script>
