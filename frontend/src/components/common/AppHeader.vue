<template>
  <!-- Fixed wrapper — always full-width, transparent background -->
  <header
    ref="headerRef"
    class="fixed top-0 left-0 right-0 z-50 transition-all duration-400 ease-out"
    :class="isScrolled ? 'py-3 px-4 sm:px-6' : 'py-4 px-4 sm:px-6'"
  >
    <!-- Inner container: pill on scroll, full-width transparent on home-top -->
    <div
      class="mx-auto flex items-center justify-between transition-all duration-400 ease-out"
      :class="[
        isScrolled
          ? 'header-pill max-w-6xl px-4 sm:px-6 h-14'
          : isHomePage
            ? 'max-w-7xl h-16 px-4 sm:px-6'
            : 'header-pill max-w-6xl px-4 sm:px-6 h-14',
      ]"
    >

      <!-- ── Brand lockup (mark + locale wordmark) ─────────────── -->
      <BrandLockup
        class="min-h-11"
        :invert-mark="logoOnDark"
        :wordmark-class="lockupWordmarkClass"
      />

      <!-- ── Desktop Nav ─────────────────────────────────────── -->
      <nav class="hidden md:flex items-center gap-1" role="navigation" :aria-label="t('nav.mainNav')">
        <RouterLink
          to="/learn"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <Book class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ t('nav.learn') }}
        </RouterLink>

        <RouterLink
          to="/quran"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <BookOpen class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ t('nav.quran') }}
        </RouterLink>

        <RouterLink
          to="/hadith"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <ScrollText class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ t('nav.hadith') }}
        </RouterLink>

        <RouterLink
          to="/library"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <Library class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ t('nav.library') }}
        </RouterLink>

        <RouterLink
          v-if="auth.can('videos')"
          to="/videos"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <Video class="w-4 h-4 shrink-0" aria-hidden="true" />
          {{ t('nav.videos') }}
        </RouterLink>

        <template v-if="auth.isLoggedIn">
          <RouterLink
            to="/dashboard"
            :class="navLinkClass"
            active-class="!text-brand bg-brand-muted"
            class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
          >
            <LayoutGrid class="w-4 h-4 shrink-0" aria-hidden="true" />
            {{ t('nav.dashboard') }}
          </RouterLink>

          <RouterLink
            v-if="auth.hasAdminAccess"
            to="/admin"
            :class="navLinkClass"
            active-class="!text-brand bg-brand-muted"
            class="flex h-9 items-center gap-1.5 whitespace-nowrap px-2.5 rounded-lg text-sm font-medium transition-all duration-200"
          >
            <Shield class="w-4 h-4 shrink-0" aria-hidden="true" />
            {{ t('nav.admin') }}
          </RouterLink>
        </template>
      </nav>

      <!-- ── Right Actions ───────────────────────────────────── -->
      <div class="flex items-center gap-2">

        <!-- Dark / Light toggle (home page only) -->
        <button v-tooltip.top="themeToggleLabel"
          v-if="isHomePage"
          @click="homeTheme.toggle()"
          :aria-label="themeToggleLabel"
          :class="isHomePage && !isScrolled
            ? homeTheme.theme.value === 'dark'
              ? 'text-white/70 hover:text-white border-white/20 hover:border-white/50 hover:bg-white/10'
              : 'text-gray-700 hover:text-gray-900 border-gray-300 hover:border-gray-400 hover:bg-gray-100'
            : 'text-gray-500 hover:text-gray-800 border-gray-200 hover:border-gray-300 hover:bg-gray-50'"
          class="hidden sm:flex items-center justify-center w-9 h-9 border rounded-lg transition-all duration-200"
        >
          <Sun v-if="homeTheme.theme.value === 'dark'" class="w-4 h-4" aria-hidden="true" />
          <Moon v-else class="w-4 h-4" aria-hidden="true" />
        </button>

        <!-- Language cycle EN → SW → AR (desktop) -->
        <button v-tooltip.top="nextLocaleTitle"
          id="lang-toggle-btn"
          @click="toggleLocale"
          :aria-label="nextLocaleTitle"
          :class="isHomePage && !isScrolled
            ? homeTheme.theme.value === 'dark'
              ? 'text-white/70 hover:text-white border-white/20 hover:border-white/50 hover:bg-white/10'
              : 'text-gray-700 hover:text-gray-900 border-gray-300 hover:border-gray-400 hover:bg-gray-100'
            : 'text-gray-500 hover:text-gray-800 border-gray-200 hover:border-gray-300 hover:bg-gray-50'"
          class="hidden sm:flex h-9 items-center gap-1.5 whitespace-nowrap text-xs font-semibold border rounded-lg px-2.5 transition-all duration-200"
        >
          <Globe class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {{ localeLabel(locale) }}
        </button>

        <!-- Auth: logged in (desktop) -->
        <template v-if="auth.isLoggedIn">
          <button v-tooltip.top="t('nav.logout')"
            id="logout-btn"
            @click="handleLogout"
            :class="isHomePage && !isScrolled
              ? homeTheme.theme.value === 'dark' ? 'text-white/60 hover:text-red-400' : 'text-gray-500 hover:text-red-500'
              : 'text-gray-400 hover:text-red-500'"
            class="hidden sm:flex h-9 items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors duration-200 px-2"
            :aria-label="t('nav.logout')"
          >
            <LogOut class="w-4 h-4 shrink-0" aria-hidden="true" />
            {{ t('nav.logout') }}
          </button>
        </template>

        <!-- Auth: logged out (desktop) -->
        <template v-else>
          <RouterLink
            id="login-btn"
            to="/login"
            :class="isHomePage && !isScrolled
              ? homeTheme.theme.value === 'dark'
                ? 'text-white/85 hover:text-white border-white/25 hover:border-white/55 hover:bg-white/10'
                : 'text-brand hover:text-brand-dark border-brand/35 hover:border-brand hover:bg-brand/5'
              : 'text-gray-700 hover:text-brand border-gray-300 hover:border-brand/40 hover:bg-brand/5'"
            class="hidden sm:inline-flex h-9 items-center gap-1.5 whitespace-nowrap text-sm font-semibold border rounded-lg px-3 transition-all duration-200"
          >
            <LogIn class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {{ t('nav.login') }}
          </RouterLink>

          <RouterLink
            id="get-started-btn"
            to="/register"
            class="hidden sm:flex h-9 items-center gap-1.5 whitespace-nowrap bg-brand hover:bg-brand-dark text-white
                   text-sm font-semibold px-3.5 rounded-lg transition-all duration-200
                   shadow-sm hover:shadow-md hover:-translate-y-px"
          >
            <UserPlus class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            {{ t('nav.getStarted') }}
          </RouterLink>
        </template>

        <!-- Hamburger button (mobile only, < md) -->
        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          :class="isHomePage && !isScrolled
            ? homeTheme.theme.value === 'dark'
              ? 'text-white/80 hover:text-white hover:bg-white/10'
              : 'text-gray-800 hover:text-gray-900 hover:bg-black/[0.06]'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'"
          class="md:hidden flex items-center justify-center w-10 h-10 -me-1 rounded-lg transition-all duration-200"
          :aria-label="t('nav.openMenu')"
          :aria-expanded="mobileMenuOpen"
        >
          <!-- Menu icon stays a menu; clicking outside or Esc closes it -->
          <Menu class="w-5 h-5" aria-hidden="true" />
        </button>

      </div>
    </div>

    <!-- ── Mobile Menu Drawer ──────────────────────────────────── -->
    <Transition
      enter-active-class="transition-all duration-200 ease-out"
      enter-from-class="opacity-0 -translate-y-2"
      enter-to-class="opacity-100 translate-y-0"
      leave-active-class="transition-all duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0"
      leave-to-class="opacity-0 -translate-y-2"
    >
      <div
        v-if="mobileMenuOpen"
        class="md:hidden mt-2 mx-auto max-w-6xl"
      >
        <nav
          class="bg-white border border-gray-100 rounded-2xl shadow-xl overflow-hidden"
          role="navigation"
          :aria-label="t('nav.mobileNav')"
        >
          <!-- Nav links -->
          <div class="p-3 space-y-1">
            <RouterLink
              to="/learn"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <Book class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('nav.learn') }}
            </RouterLink>

            <RouterLink
              to="/quran"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <BookOpen class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('nav.quran') }}
            </RouterLink>

            <RouterLink
              to="/hadith"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <ScrollText class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('nav.hadith') }}
            </RouterLink>

            <RouterLink
              to="/library"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <Library class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('nav.library') }}
            </RouterLink>

            <RouterLink
              v-if="auth.can('videos')"
              to="/videos"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <Video class="w-4 h-4 shrink-0" aria-hidden="true" />
              {{ t('nav.videos') }}
            </RouterLink>

            <template v-if="auth.isLoggedIn">
              <RouterLink
                to="/dashboard"
                active-class="bg-brand-muted text-brand"
                class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                @click="mobileMenuOpen = false"
              >
                <LayoutGrid class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('nav.dashboard') }}
              </RouterLink>

              <RouterLink
                v-if="auth.hasAdminAccess"
                to="/admin"
                active-class="bg-brand-muted text-brand"
                class="flex min-h-10 items-center gap-3 whitespace-nowrap px-3.5 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                @click="mobileMenuOpen = false"
              >
                <Shield class="w-4 h-4 shrink-0" aria-hidden="true" />
                {{ t('nav.admin') }}
              </RouterLink>
            </template>
          </div>

          <!-- Divider + footer actions -->
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 p-3">

            <!-- Language toggle -->
            <button
              @click="toggleLocale"
              class="flex h-9 items-center gap-1.5 whitespace-nowrap text-xs font-semibold border border-gray-200 text-gray-500 hover:text-gray-800 hover:border-gray-300 hover:bg-gray-50 rounded-lg px-2.5 transition-all duration-200"
            >
              <Globe class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {{ localeLabel(locale) }}
            </button>

            <!-- Dark / Light toggle (home page only) -->
            <button v-tooltip.top="themeToggleLabel"
              v-if="isHomePage"
              @click="homeTheme.toggle()"
              :aria-label="themeToggleLabel"
              class="flex h-9 items-center gap-1.5 whitespace-nowrap text-xs font-semibold border border-gray-200 text-gray-500
                     hover:text-gray-800 hover:border-gray-300 hover:bg-gray-50 rounded-lg px-2.5
                     transition-all duration-200"
            >
              <Sun v-if="homeTheme.theme.value === 'dark'" class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <Moon v-else class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {{ homeTheme.theme.value === 'dark' ? t('nav.lightMode') : t('nav.darkMode') }}
            </button>

            <!-- Auth actions -->
            <div class="flex items-center gap-2">
              <template v-if="auth.isLoggedIn">
                <button
                  @click="handleLogout"
                  class="flex h-9 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-gray-400 hover:text-red-500 px-2.5 rounded-lg transition-colors"
                >
                  <LogOut class="w-4 h-4 shrink-0" aria-hidden="true" />
                  {{ t('nav.logout') }}
                </button>
              </template>
              <template v-else>
                <RouterLink
                  to="/login"
                  class="inline-flex h-9 items-center gap-1.5 whitespace-nowrap text-sm font-semibold border border-gray-300 text-gray-700 hover:text-brand hover:border-brand/40 hover:bg-brand/5 px-3 rounded-lg transition-all duration-200"
                  @click="mobileMenuOpen = false"
                >
                  <LogIn class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {{ t('nav.login') }}
                </RouterLink>
                <RouterLink
                  to="/register"
                  class="flex h-9 items-center gap-1.5 whitespace-nowrap bg-brand hover:bg-brand-dark text-white text-sm font-semibold px-3.5 rounded-lg transition-all duration-200"
                  @click="mobileMenuOpen = false"
                >
                  <UserPlus class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {{ t('nav.getStarted') }}
                </RouterLink>
              </template>
            </div>

          </div>
        </nav>
      </div>
    </Transition>

  </header>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { cycleLocale, localeLabel, LOCALES } from '@/i18n'
import { useHomeTheme } from '@/composables/useHomeTheme'
import BrandLockup from '@/components/common/BrandLockup.vue'
import {
  Book,
  BookOpen,
  Globe,
  LayoutGrid,
  Library,
  LogIn,
  LogOut,
  Menu,
  Moon,
  ScrollText,
  Shield,
  Sun,
  UserPlus,
  Video,
} from '@lucide/vue'

const auth      = useAuthStore()
const route     = useRoute()
const router    = useRouter()
const homeTheme = useHomeTheme()
const { t, locale } = useI18n({ useScope: 'global' })

// ── Scroll state ───────────────────────────────────────────────────
const isScrolled  = ref(false)
const SCROLL_THRESHOLD = 60

function handleScroll() {
  isScrolled.value = window.scrollY > SCROLL_THRESHOLD
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  handleScroll()
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
})

// ── Mobile menu ────────────────────────────────────────────────────
const mobileMenuOpen = ref(false)

// Close mobile menu on route change, outside click or Escape
watch(() => route.fullPath, () => { mobileMenuOpen.value = false })
const headerRef = ref(null)
function onOutsidePointer(event) {
  if (mobileMenuOpen.value && headerRef.value && !headerRef.value.contains(event.target)) {
    mobileMenuOpen.value = false
  }
}
function onEscape(event) {
  if (event.key === 'Escape') mobileMenuOpen.value = false
}
onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePointer)
  document.addEventListener('keydown', onEscape)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', onOutsidePointer)
  document.removeEventListener('keydown', onEscape)
})

// ── Route helpers ──────────────────────────────────────────────────
const isHomePage = computed(() => route.name === 'home')

// ── Dynamic nav link classes ───────────────────────────────────────
const navLinkClass = computed(() => {
  if (!isHomePage.value || isScrolled.value) return 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
  return homeTheme.theme.value === 'dark'
    ? 'text-white/70 hover:text-white hover:bg-white/10'
    : 'text-gray-800 hover:text-gray-900 hover:bg-black/[0.06]'
})

// Dark-green mark is invisible on the dark home hero — invert until the white pill appears.
const logoOnDark = computed(() =>
  isHomePage.value && !isScrolled.value && homeTheme.theme.value === 'dark',
)

const lockupWordmarkClass = computed(() => {
  if (!isHomePage.value || isScrolled.value) return 'text-gray-900'
  return homeTheme.theme.value === 'dark' ? 'text-white' : 'text-gray-900'
})

// ── Auth ───────────────────────────────────────────────────────────
function handleLogout() {
  mobileMenuOpen.value = false
  auth.logout()
  router.push('/')
}

// ── Locale cycle EN → SW → AR ──────────────────────────────────────
const nextLocaleTitle = computed(() => {
  const next = LOCALES[(LOCALES.indexOf(locale.value) + 1) % LOCALES.length]
  return t('nav.switchLanguage', { language: localeLabel(next) })
})

const themeToggleLabel = computed(() => (
  homeTheme.theme.value === 'dark' ? t('nav.switchToLight') : t('nav.switchToDark')
))


function toggleLocale() {
  cycleLocale(locale.value)
}
</script>

<style scoped>
/* Brand focus ring; the browser default ring reads as blue on these controls. */
a:focus-visible,
button:focus-visible {
  outline: 2px solid #0B3D2E;
  outline-offset: 2px;
}
</style>

