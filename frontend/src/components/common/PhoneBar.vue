<!-- The four main sections for signed-in learners, fixed to the bottom below 1024px. Visitors find them in PhoneMenu. App.vue keeps room for it in --phone-bar. -->
<template>
  <nav
    v-if="shown"
    v-show="!typing"
    class="phone-bar fixed inset-x-0 bottom-0 z-40 box-border flex h-[calc(70px_+_env(safe-area-inset-bottom))] border-t border-divider bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    :aria-label="t('nav.mainNav')"
  >
    <RouterLink
      v-for="section in SECTIONS"
      :key="section.to"
      :to="section.to"
      class="flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] text-xs focus-visible:[outline-offset:-3px]"
      :class="inSection(route.path, section.to) ? 'font-semibold text-heading' : 'text-body'"
      :aria-current="inSection(route.path, section.to) ? 'page' : undefined"
    >
      <span
        class="flex h-[30px] w-14 items-center justify-center rounded-full"
        :class="inSection(route.path, section.to) ? 'bg-highlight text-on-highlight' : ''"
      >
        <i class="pi text-[21px]" :class="section.icon" aria-hidden="true" />
      </span>
      <span class="max-w-full truncate">{{ t(section.label) }}</span>
    </RouterLink>
  </nav>
</template>

<script>
import { computed, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

export const SECTIONS = [
  { to: '/learn', label: 'nav.learn', icon: 'pi-graduation-cap' },
  { to: '/quran', label: 'nav.quran', icon: 'pi-book' },
  { to: '/hadith', label: 'nav.hadith', icon: 'pi-comment' },
  { to: '/library', label: 'nav.library', icon: 'pi-building-columns' },
]

export const inSection = (path, to) => path === to || path.startsWith(`${to}/`)

// Not on full-screen or sign-in pages, nor where a page has its own header (the dashboard's menu).
export function usePhoneBar() {
  const auth = useAuthStore()
  const route = useRoute()
  return computed(() => auth.isLoggedIn && !route.meta.fullScreen && !route.meta.ownHeader && !route.meta.guestOnly)
}

/** True while a text box has focus: the keyboard is then open and the bar steps aside. */
export const typing = ref(false)
</script>

<script setup>
import { nextTick, onMounted, onUnmounted, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const TEXT_BOX = [
  'textarea',
  '[contenteditable]:not([contenteditable="false"])',
  'input:not([type])',
  ...['text', 'search', 'email', 'password', 'tel', 'url', 'number'].map(type => `input[type="${type}"]`),
].join(', ')
const isTextBox = (el) => Boolean(el?.matches?.(TEXT_BOX) && !el.readOnly)

const route = useRoute()
const shown = usePhoneBar()
const { t } = useI18n({ useScope: 'global' })

const check = () => { typing.value = isTextBox(document.activeElement) }
const onFocusIn = (event) => { typing.value = isTextBox(event.target) }
const onFocusOut = (event) => { typing.value = isTextBox(event.relatedTarget) }

// Not every browser reports the focus lost when the box leaves with its page.
watch(() => route.fullPath, () => nextTick(check))

onMounted(() => {
  check()
  document.addEventListener('focusin', onFocusIn)
  document.addEventListener('focusout', onFocusOut)
})
onUnmounted(() => {
  document.removeEventListener('focusin', onFocusIn)
  document.removeEventListener('focusout', onFocusOut)
  typing.value = false
})
</script>

<style>
/* A link reached by keyboard is scrolled to above the bar, not behind it. */
@media (max-width: 1023px) {
  html:has(.phone-bar) { scroll-padding-bottom: calc(70px + env(safe-area-inset-bottom)); }
}
</style>
