<template>
  <footer class="bg-footer text-on-band">
    <div class="mx-auto max-w-[1440px] px-[clamp(20px,7vw,100px)] pb-10 pt-12 text-base">
      <div class="flex flex-col gap-x-14 gap-y-6 min-[1141px]:flex-row min-[1141px]:items-center min-[1141px]:justify-between">
        <BrandLockup on-band />
        <nav :aria-label="t('nav.footer')" class="grid grid-cols-2 gap-x-7 font-medium sm:flex sm:flex-wrap">
          <RouterLink v-for="link in links" :key="link.to" :to="link.to" class="flex min-h-11 items-center text-white hover:text-highlight">{{ t(link.label) }}</RouterLink>
        </nav>
      </div>
      <div class="mt-8 flex flex-col gap-x-10 gap-y-4 border-t border-white/15 pt-7 text-[15px] leading-relaxed min-[1141px]:flex-row min-[1141px]:justify-between">
        <p class="whitespace-nowrap">© {{ new Date().getFullYear() }} {{ t('brand.lockup') }}</p>
        <p>
          {{ t('home.footer.madeBy') }}
          <!-- The names stay together on one line. -->
          <strong class="whitespace-nowrap font-semibold text-white">{{ t('home.footer.names') }}</strong>
        </p>
        <p>
          {{ t('home.footer.developedBy') }}
          <a href="https://aionexus.co.tz" target="_blank" rel="noopener noreferrer" class="whitespace-nowrap text-white underline underline-offset-4 hover:text-highlight">AIO Nexus Solutions</a>
        </p>
      </div>
    </div>
  </footer>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BrandLockup from '@/components/common/BrandLockup.vue'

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
