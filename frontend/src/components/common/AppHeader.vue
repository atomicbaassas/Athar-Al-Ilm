<template>
  <header class="pointer-events-none sticky top-0 z-50 bg-page px-3 pt-3 sm:px-6">
    <div class="mx-auto max-w-[1440px]">
    <div
      ref="headerRef"
      class="pointer-events-auto box-border flex flex-wrap items-center justify-between gap-x-8 gap-y-3 rounded-card border border-divider bg-card px-4 py-3 shadow-md sm:px-6"
    >
      <!-- The brand + menu toggle always sit on one row on a phone. -->
      <BrandLockup class="max-w-full flex-1 min-[1141px]:flex-none" />

      <button
        type="button"
        class="athar-btn-secondary !min-h-11 shrink-0 !px-4 min-[1141px]:hidden"
        :aria-expanded="menuOpen"
        aria-controls="site-menu"
        @click="menuOpen = !menuOpen"
      >
        {{ t('nav.menu') }}
      </button>

      <div
        id="site-menu"
        class="min-w-0 min-[1141px]:flex min-[1141px]:flex-1 min-[1141px]:flex-row min-[1141px]:items-center min-[1141px]:justify-between min-[1141px]:gap-6"
        :class="menuOpen ? 'flex basis-full flex-col items-stretch gap-3 border-t border-divider pt-3 min-[1141px]:basis-0 min-[1141px]:border-0 min-[1141px]:pt-0' : 'hidden'"
      >
        <nav
          :aria-label="t('nav.mainNav')"
          class="flex flex-col text-base font-medium min-[1141px]:flex-row min-[1141px]:items-center min-[1141px]:justify-center min-[1141px]:gap-[clamp(14px,2vw,28px)]"
          :class="{ 'max-lg:hidden': phoneBar && links.every(link => link.inBar) }"
        >
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="flex min-h-11 items-center whitespace-nowrap rounded-control px-3.5 text-heading hover:bg-panel hover:text-link-hover min-[1141px]:rounded-none min-[1141px]:px-0 min-[1141px]:hover:bg-transparent"
            :class="{ 'max-lg:hidden': phoneBar && link.inBar }"
            @click="menuOpen = false"
          >
            <span :class="{ 'border-b-2 border-highlight pb-0.5': inSection(route.path, link.to) }">{{ t(link.label) }}</span>
          </RouterLink>
        </nav>

        <div class="flex flex-wrap items-center gap-x-3 gap-y-2 text-base font-medium min-[1141px]:flex-nowrap">
          <ThemeToggle />
          <LanguageSelect />
          <RouterLink
            v-if="auth.isLoggedIn"
            to="/dashboard"
            class="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-navy px-5 text-on-navy hover:bg-navy/90"
            :aria-label="auth.firstName ? `${auth.firstName}, ${t('nav.myDashboard')}` : undefined"
          >
            <i class="pi pi-user text-sm" aria-hidden="true" />
            <span class="max-w-[10rem] truncate" dir="auto">{{ auth.firstName || t('nav.myDashboard') }}</span>
          </RouterLink>
          <RouterLink
            v-else
            id="login-btn"
            data-guest
            to="/login"
            class="flex min-h-11 items-center whitespace-nowrap rounded-full bg-navy px-5 text-on-navy hover:bg-navy/90"
          >{{ t('nav.login') }}</RouterLink>
        </div>
      </div>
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
import { SECTIONS, hasPhoneBar, inSection } from '@/components/common/PhoneBar.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n({ useScope: 'global' })

// Where the phone bar shows, the menu does not repeat its four links.
const phoneBar = computed(() => hasPhoneBar(route.meta))
const links = computed(() => [
  ...SECTIONS.map(section => ({ ...section, inBar: true })),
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
