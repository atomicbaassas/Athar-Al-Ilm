<template>
  <!-- Pattern: Marketing — utility -->
  <PageShell width="reading" class="text-center">
    <div class="mx-auto mb-5 w-12 h-12 rounded-xl bg-brand/10 text-brand flex items-center justify-center">
      <Compass class="w-6 h-6" aria-hidden="true" />
    </div>
    <h1 class="text-3xl font-semibold text-gray-900 tracking-tight">Page not found</h1>
    <p class="mt-3 text-gray-600 font-arabic" lang="ar" dir="rtl">الصفحة غير موجودة</p>
    <p class="mt-1 text-gray-500" lang="sw">Ukurasa haujapatikana</p>
    <RouterLink
      to="/"
      class="inline-flex items-center justify-center gap-2 min-h-9 mt-8 px-4 py-2 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark transition-colors"
    >
      <Home class="w-4 h-4" aria-hidden="true" />
      Athar Al 'Ilm
    </RouterLink>
  </PageShell>
</template>

<script setup>
import { useRoute, RouterLink } from 'vue-router'
import { Compass, Home } from '@lucide/vue'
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
