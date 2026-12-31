<template>
  <header
    ref="headerRef"
    class="mx-auto box-border flex max-w-[1440px] flex-wrap items-center justify-between gap-x-10 gap-y-4 px-[clamp(20px,7vw,100px)] py-[18px]"
  >
    <BrandLockup />

    <button
      type="button"
      class="inline-flex min-h-11 items-center rounded-full border border-field bg-card px-[18px] font-medium text-heading min-[1141px]:hidden"
      :aria-expanded="menuOpen"
      aria-controls="site-menu"
      @click="menuOpen = !menuOpen"
    >
      {{ t('nav.menu') }}
    </button>

    <div
      id="site-menu"
      class="min-[1141px]:flex min-[1141px]:flex-1 min-[1141px]:flex-row min-[1141px]:items-center min-[1141px]:justify-between min-[1141px]:gap-8"
      :class="menuOpen ? 'flex basis-full flex-col items-stretch gap-1 min-[1141px]:basis-0' : 'hidden'"
    >
      <nav :aria-label="t('nav.mainNav')" class="flex flex-col text-base font-medium min-[1141px]:flex-row min-[1141px]:gap-[clamp(16px,2.1vw,30px)]">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="flex min-h-11 items-center whitespace-nowrap text-heading hover:text-link-hover"
          :class="{ 'shadow-[inset_0_-3px_0_#FDB93F]': route.path === link.to || route.path.startsWith(`${link.to}/`) }"
        >
          {{ t(link.label) }}
        </RouterLink>
      </nav>

      <div class="flex flex-wrap items-center gap-x-5 gap-y-3 text-base font-medium min-[1141px]:flex-nowrap">
        <ThemeToggle />
        <LanguageSelect />
        <RouterLink
          v-if="auth.isLoggedIn"
          to="/dashboard"
          class="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-navy px-5 text-on-navy hover:bg-navy/90"
          :aria-label="auth.firstName ? `${auth.firstName}, ${t('nav.myDashboard')}` : undefined"
        >
          <i class="pi pi-user text-[15px]" aria-hidden="true" />
          <span class="max-w-[10rem] truncate" dir="auto">{{ auth.firstName || t('nav.myDashboard') }}</span>
        </RouterLink>
        <RouterLink v-else id="login-btn" data-guest to="/login" class="flex min-h-11 items-center whitespace-nowrap rounded-full bg-navy px-5 text-on-navy hover:bg-navy/90">{{ t('nav.login') }}</RouterLink>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import BrandLockup from '@/components/common/BrandLockup.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n({ useScope: 'global' })

const links = computed(() => [
  { to: '/learn', label: 'nav.learn' },
  { to: '/quran', label: 'nav.quran' },
  { to: '/hadith', label: 'nav.hadith' },
  { to: '/library', label: 'nav.library' },
  ...(auth.can('videos') ? [{ to: '/videos', label: 'nav.videos' }] : []),
  ...(auth.hasAdminAccess ? [{ to: '/admin', label: 'nav.admin' }] : []),
])

// The folded menu closes on route change, outside click or Escape.
const menuOpen = ref(false)
const headerRef = ref(null)
watch(() => route.fullPath, () => { menuOpen.value = false })
function onOutsidePointer(event) {
  if (!headerRef.value?.contains(event.target)) menuOpen.value = false
}
function onEscape(event) {
  if (event.key === 'Escape') menuOpen.value = false
}
onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointer)
  document.addEventListener('keydown', onEscape)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onOutsidePointer)
  document.removeEventListener('keydown', onEscape)
})
</script>
