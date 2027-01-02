<!-- The site's menu on phones and narrow screens: one icon, and a list. Home is the landing page. -->
<template>
  <button
    v-bind="$attrs"
    type="button"
    class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border"
    :class="onBand ? 'border-quiet text-white' : 'border-field text-heading'"
    :aria-label="t('nav.menu')"
    :title="t('nav.menu')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = true"
  >
    <i class="pi pi-bars text-lg" aria-hidden="true" />
  </button>

  <SheetPanel v-if="open" modal :title="t('nav.menu')" @close="open = false">
    <nav :aria-label="t('nav.menu')">
      <ul class="m-0 list-none divide-y divide-divider p-0">
        <li v-for="link in links" :key="link.to" :class="{ 'max-lg:hidden': link.inBar }">
          <RouterLink :to="link.to" class="row" :class="{ 'font-semibold': isHere(link.to) }" :aria-current="isHere(link.to) ? 'page' : undefined" @click="open = false">
            <i class="pi" :class="link.icon" aria-hidden="true" />
            <span class="min-w-0 flex-1 truncate">{{ t(link.label) }}</span>
          </RouterLink>
        </li>
        <li class="row">
          <i class="pi pi-globe" aria-hidden="true" />
          <span class="flex-1" aria-hidden="true">{{ t('nav.language') }}</span>
          <LanguageSelect />
        </li>
        <li>
          <button type="button" class="row w-full text-start" @click="toggle">
            <i class="pi" :class="theme === 'dark' ? 'pi-sun' : 'pi-moon'" aria-hidden="true" />
            <span class="flex-1">{{ theme === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark') }}</span>
          </button>
        </li>
      </ul>
    </nav>
  </SheetPanel>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import { SECTIONS, inSection, usePhoneBar } from '@/components/common/PhoneBar.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'

// The page's classes belong on the button: the sheet beside it takes none.
defineOptions({ inheritAttrs: false })
defineProps({ onBand: { type: Boolean, default: false } })
const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n({ useScope: 'global' })
const { theme, toggle } = useTheme()
const phoneBar = usePhoneBar()
const open = ref(false)
watch(() => route.path, () => { open.value = false })

const isHere = (to) => inSection(route.path, to)
// Visitors find the four sections here. Signed-in learners have them in the phone bar.
const links = computed(() => [
  { to: '/', label: 'nav.home', icon: 'pi-home' },
  ...SECTIONS.map(section => ({ ...section, inBar: phoneBar.value })),
  ...(auth.can('videos') ? [{ to: '/videos', label: 'nav.videos', icon: 'pi-video' }] : []),
  ...(auth.hasAdminAccess ? [{ to: '/admin', label: 'nav.admin', icon: 'pi-cog' }] : []),
  auth.isLoggedIn
    ? { to: '/dashboard', label: 'nav.myDashboard', icon: 'pi-user' }
    : { to: '/login', label: 'nav.login', icon: 'pi-sign-in' },
])
</script>

<style scoped>
.row { display: flex; min-height: 56px; align-items: center; gap: 14px; color: rgb(var(--heading)); }
.row > .pi { width: 24px; flex-shrink: 0; text-align: center; font-size: 19px; }
</style>
