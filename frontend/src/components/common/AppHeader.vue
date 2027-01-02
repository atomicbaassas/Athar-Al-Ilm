<template>
  <header class="pointer-events-none site-header sticky z-50 px-3 pt-3 sm:px-6">
    <div class="mx-auto max-w-[1440px]">
    <div
      class="pointer-events-auto box-border flex items-center justify-between gap-x-8 rounded-card border border-divider bg-card px-4 py-3 shadow-md sm:px-6"
    >
      <!-- Below 1141px the links fold into the menu icon. -->
      <BrandLockup class="max-w-full flex-1 min-[1141px]:flex-none" />

      <PhoneMenu class="min-[1141px]:hidden" />

      <div class="hidden min-w-0 flex-1 items-center justify-between gap-6 min-[1141px]:flex">
        <nav :aria-label="t('nav.mainNav')" class="flex items-center justify-center gap-[clamp(14px,2vw,28px)] text-base font-medium">
          <RouterLink
            v-for="link in links"
            :key="link.to"
            :to="link.to"
            class="flex min-h-11 items-center whitespace-nowrap text-heading hover:text-link-hover"
          >
            <span :class="{ 'border-b-2 border-highlight pb-0.5': inSection(route.path, link.to) }">{{ t(link.label) }}</span>
          </RouterLink>
        </nav>

        <div class="flex items-center gap-3 text-base font-medium">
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
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import BrandLockup from '@/components/common/BrandLockup.vue'
import { SECTIONS, inSection } from '@/components/common/PhoneBar.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import PhoneMenu from '@/components/common/PhoneMenu.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n({ useScope: 'global' })

const links = computed(() => [
  ...SECTIONS,
  ...(auth.can('videos') ? [{ to: '/videos', label: 'nav.videos' }] : []),
  ...(auth.hasAdminAccess ? [{ to: '/admin', label: 'nav.admin' }] : []),
])
</script>
