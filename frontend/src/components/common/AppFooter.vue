<template>
  <footer class="border-t-[10px] border-footer bg-footer text-on-band">
    <div class="mx-auto flex max-w-[1440px] flex-wrap justify-between gap-x-14 gap-y-5 px-[clamp(20px,7vw,100px)] pb-11 pt-9 text-base">
      <nav :aria-label="t('nav.footer')" class="flex flex-wrap gap-x-[26px] font-medium">
        <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="flex min-h-11 items-center text-white hover:text-highlight">{{ t(link.label) }}</RouterLink>
      </nav>
      <p class="max-w-[460px] flex-[0_1_460px]"><slot /></p>
    </div>
  </footer>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })
const links = [
  { to: '/learn', label: 'nav.learn' },
  { to: '/quran', label: 'nav.quran' },
  { to: '/hadith', label: 'nav.hadith' },
  { to: '/library', label: 'nav.library' },
  { to: '/contributors', label: 'nav.contributors' },
  { to: '/privacy', label: 'nav.privacy' },
  { to: '/terms', label: 'nav.terms' },
]
</script>
