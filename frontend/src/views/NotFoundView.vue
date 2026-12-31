<template>
  <!-- Pattern: Marketing — utility -->
  <PageHeader title="Page not found" />
  <PageShell width="reading" class="text-center">
    <p class="font-arabic text-[24px] text-heading" lang="ar" dir="rtl">الصفحة غير موجودة</p>
    <p class="mt-1" lang="sw">Ukurasa haujapatikana</p>
    <RouterLink to="/" class="athar-btn-main mt-8">
      <i class="pi pi-home" aria-hidden="true" />
      Athar Al 'Ilm
    </RouterLink>
  </PageShell>
</template>

<script setup>
import { useRoute, RouterLink } from 'vue-router'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'

const route = useRoute()

useSeo(() => ({
  title: 'Page not found',
  description: 'This address is not a page on Athar Al \'Ilm.',
  url: `${SEO_ORIGIN}${route.path}`,
  noindex: true,
}))
</script>
