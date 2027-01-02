<template>
  <!-- --phone-bar: the room everything fixed to the bottom leaves free. -->
  <div
    id="athar-app"
    class="[--phone-bar:env(safe-area-inset-bottom)]"
    :class="{ 'max-lg:[--phone-bar:calc(70px_+_env(safe-area-inset-bottom))]': phoneBar && !typing, 'hero-bar': heroBar, 'hero-bar--wide': route.meta.phoneBand }"
  >
    <AppHeader
      v-if="!route.meta.fullScreen && !route.meta.ownHeader"
      :class="{ 'max-lg:hidden': route.meta.phoneBand }"
    />
    <main
      class="min-h-screen"
      :class="playerBarVisible ? 'pb-[calc(7rem_+_var(--phone-bar))]' : phoneBar ? 'pb-[var(--phone-bar)]' : ''"
    >
      <EmailVerificationBanner v-if="!route.meta.fullScreen" />
      <RouterView />
    </main>

    <MiniPlayer :bar-hidden="playerBarHidden" />

    <PhoneBar />

    <!-- Global admin-authored pop-up modals (logged-in users, normal pages) -->
    <AnnouncementModal v-if="features.isEnabled('announcement_modals')" />

    <!-- Badge celebration popups (logged-in users, normal pages) -->
    <BadgeRewardModal v-if="features.isEnabled('badges')" />
  </div>
</template>

<script setup>
import { computed, onMounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useHead } from '@unhead/vue'
import { useAuthStore } from '@/stores/auth'
import { useFeaturesStore } from '@/stores/features'
import { usePlayerStore } from '@/stores/player'
import { setLightOnly, startTheme } from '@/composables/useTheme'
import quranFont from '@/assets/fonts/athar-quran.woff2?url'
import { clearLastLesson } from '@/utils/lessonAudio'
import AppHeader from '@/components/common/AppHeader.vue'
import MiniPlayer from '@/components/audio/MiniPlayer.vue'
import PhoneBar, { typing, usePhoneBar } from '@/components/common/PhoneBar.vue'
import AnnouncementModal from '@/components/AnnouncementModal.vue'
import BadgeRewardModal from '@/components/BadgeRewardModal.vue'
import EmailVerificationBanner from '@/components/EmailVerificationBanner.vue'

const auth     = useAuthStore()
const features = useFeaturesStore()
const player   = usePlayerStore()
const route    = useRoute()

// The bar hides on admin and Quran pages, and on the lesson whose page already has its own player.
const playerBarHidden = computed(() => (
  !!route.meta.fullScreen
  || route.name === 'quran'
  || route.name === 'quran-dua'
  || (route.name === 'lesson' && route.params.lessonSlug === player.current?.slug)
))
const playerBarVisible = computed(() => player.hasItem && !playerBarHidden.value)
const phoneBar = usePhoneBar()
// Pages whose title band or landing scene runs up behind the site header (main.css).
const heroBar = computed(() => !route.meta.fullScreen && !route.meta.ownHeader)

// Logging out ends playback and forgets the last lesson, so the next learner on this device doesn't see it.
watch(() => auth.isLoggedIn, (signedIn, wasSignedIn) => {
  if (wasSignedIn && !signedIn) {
    player.close()
    clearLastLesson()
  }
})

// Keep auth/personalized routes out of search indexes (they're also excluded
// from prerender + sitemap). Overrides the index.html default robots tag.
useHead(() => (route.meta.noindex ? { meta: [{ name: 'robots', content: 'noindex, nofollow' }] } : {}))

// Pages that open on Arabic text fetch its font first, so the lines do not move when it arrives.
const ARABIC_FIRST = ['home', 'quran', 'quran-dua', 'hadith', 'contributors']
useHead(() => (ARABIC_FIRST.includes(route.name)
  ? { link: [{ rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: quranFont }] }
  : {}))

onMounted(() => {
  // The right page is on screen now (see index.html).
  delete document.documentElement.dataset.waiting
  delete document.documentElement.dataset.signedIn
  startTheme()
  watch(() => route.path.startsWith('/admin'), setLightOnly, { immediate: true })
  // Restore session from localStorage on app load
  // Only a rejected token ends the session; a network/5xx failure keeps it.
  if (auth.token) {
    auth.fetchUser().catch((err) => {
      if (err?.response?.status === 401) auth.logout()
    })
  }
  // Load the effective feature-flag map (works for anonymous users too).
  features.loadFlags()
})
</script>
