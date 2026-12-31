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
      <nav class="hidden lg:flex items-center gap-1" role="navigation" :aria-label="t('nav.mainNav')">
        <RouterLink
          to="/learn"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
          </svg>
          {{ t('nav.learn') }}
        </RouterLink>

        <RouterLink
          to="/quran"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
            <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
            <path d="M8 7h8M8 11h6"/>
          </svg>
          {{ t('nav.quran') }}
        </RouterLink>

        <RouterLink
          to="/hadith"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
          </svg>
          {{ t('nav.hadith') }}
        </RouterLink>

        <RouterLink
          to="/library"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
          </svg>
          {{ t('nav.library') }}
        </RouterLink>

        <RouterLink
          v-if="auth.can('videos')"
          to="/videos"
          :class="navLinkClass"
          active-class="!text-brand bg-brand-muted"
          class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
          </svg>
          {{ t('nav.videos') }}
        </RouterLink>

        <template v-if="auth.isLoggedIn">
          <RouterLink
            to="/dashboard"
            :class="navLinkClass"
            active-class="!text-brand bg-brand-muted"
            class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="3" y="14" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/>
            </svg>
            {{ t('nav.dashboard') }}
          </RouterLink>

          <RouterLink
            v-if="auth.hasAdminAccess"
            to="/admin"
            :class="navLinkClass"
            active-class="!text-brand bg-brand-muted"
            class="flex min-h-11 items-center gap-1.5 whitespace-nowrap px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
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
          class="hidden sm:flex items-center justify-center w-11 h-11 border rounded-lg transition-all duration-200"
        >
          <!-- Sun: currently dark → click to go light -->
          <svg v-if="homeTheme.theme.value === 'dark'" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4"/>
            <path stroke-linecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
          </svg>
          <!-- Moon: currently light → click to go dark -->
          <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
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
          class="hidden sm:flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-semibold border rounded-lg px-3 py-2 transition-all duration-200"
        >
          <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10"/>
            <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
          </svg>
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
            class="hidden sm:flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-medium transition-colors duration-200 px-2"
            :aria-label="t('nav.logout')"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            {{ t('nav.logout') }}
          </button>
        </template>

        <!-- Auth: logged out (desktop) -->
        <template v-else>
          <RouterLink
            id="login-btn"
            to="/login"
            :class="isHomePage && !isScrolled
              ? homeTheme.theme.value === 'dark' ? 'text-white/70 hover:text-white' : 'text-gray-700 hover:text-gray-900'
              : 'text-gray-600 hover:text-gray-900'"
            class="hidden sm:inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium transition-colors duration-200 px-2"
          >
            {{ t('nav.login') }}
          </RouterLink>

          <RouterLink
            id="get-started-btn"
            to="/register"
            class="hidden sm:flex min-h-11 items-center gap-1.5 whitespace-nowrap bg-brand hover:bg-brand-dark text-white
                   text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-200
                   shadow-sm hover:shadow-brand/30 hover:shadow-md hover:-translate-y-px"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
            </svg>
            {{ t('nav.getStarted') }}
          </RouterLink>
        </template>

        <!-- Hamburger button (below lg) -->
        <button
          type="button"
          @click="mobileMenuOpen = !mobileMenuOpen"
          :class="isHomePage && !isScrolled
            ? homeTheme.theme.value === 'dark'
              ? 'text-white/80 hover:text-white hover:bg-white/10'
              : 'text-gray-800 hover:text-gray-900 hover:bg-black/[0.06]'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'"
          class="lg:hidden flex items-center justify-center w-11 h-11 -me-2 rounded-lg transition-all duration-200"
          :aria-label="t('nav.openMenu')"
          :aria-expanded="mobileMenuOpen"
        >
          <!-- Menu icon stays a menu; clicking outside or Esc closes it -->
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/>
          </svg>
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
        class="lg:hidden mt-2 mx-auto max-w-6xl"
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
              class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
              </svg>
              {{ t('nav.learn') }}
            </RouterLink>

            <RouterLink
              to="/quran"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                <path d="M8 7h8M8 11h6"/>
              </svg>
              {{ t('nav.quran') }}
            </RouterLink>

            <RouterLink
              to="/hadith"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
              </svg>
              {{ t('nav.hadith') }}
            </RouterLink>

            <RouterLink
              to="/library"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
              </svg>
              {{ t('nav.library') }}
            </RouterLink>

            <RouterLink
              v-if="auth.can('videos')"
              to="/videos"
              active-class="bg-brand-muted text-brand"
              class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
              @click="mobileMenuOpen = false"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
              </svg>
              {{ t('nav.videos') }}
            </RouterLink>

            <template v-if="auth.isLoggedIn">
              <RouterLink
                to="/dashboard"
                active-class="bg-brand-muted text-brand"
                class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                @click="mobileMenuOpen = false"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="3" width="7" height="7" rx="1"/>
                  <rect x="14" y="3" width="7" height="7" rx="1"/>
                  <rect x="3" y="14" width="7" height="7" rx="1"/>
                  <rect x="14" y="14" width="7" height="7" rx="1"/>
                </svg>
                {{ t('nav.dashboard') }}
              </RouterLink>

              <RouterLink
                v-if="auth.hasAdminAccess"
                to="/admin"
                active-class="bg-brand-muted text-brand"
                class="flex min-h-11 items-center gap-3 whitespace-nowrap px-4 py-3 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors"
                @click="mobileMenuOpen = false"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                {{ t('nav.admin') }}
              </RouterLink>
            </template>
          </div>

          <!-- Divider + footer actions -->
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 p-3">

            <!-- Language toggle -->
            <button
              @click="toggleLocale"
              class="flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-semibold border border-gray-200 text-gray-500 hover:text-gray-800 hover:border-gray-300 hover:bg-gray-50 rounded-lg px-3 py-2 transition-all duration-200"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"/>
                <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              {{ localeLabel(locale) }}
            </button>

            <!-- Dark / Light toggle (home page only) -->
            <button v-tooltip.top="themeToggleLabel"
              v-if="isHomePage"
              @click="homeTheme.toggle()"
              :aria-label="themeToggleLabel"
              class="flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-semibold border border-gray-200 text-gray-500
                     hover:text-gray-800 hover:border-gray-300 hover:bg-gray-50 rounded-lg px-3 py-2
                     transition-all duration-200"
            >
              <svg v-if="homeTheme.theme.value === 'dark'" class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="4"/>
                <path stroke-linecap="round" d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>
              </svg>
              <svg v-else class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
              {{ homeTheme.theme.value === 'dark' ? t('nav.lightMode') : t('nav.darkMode') }}
            </button>

            <!-- Auth actions -->
            <div class="flex items-center gap-2">
              <template v-if="auth.isLoggedIn">
                <button
                  @click="handleLogout"
                  class="flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-medium text-gray-400 hover:text-red-500 px-3 py-2 rounded-xl transition-colors"
                >
                  <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                  {{ t('nav.logout') }}
                </button>
              </template>
              <template v-else>
                <RouterLink
                  to="/login"
                  class="inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium text-gray-600 hover:text-gray-900 px-3 py-2 rounded-xl transition-colors"
                  @click="mobileMenuOpen = false"
                >
                  {{ t('nav.login') }}
                </RouterLink>
                <RouterLink
                  to="/register"
                  class="flex min-h-11 items-center gap-1.5 whitespace-nowrap bg-brand hover:bg-brand-dark text-white text-sm font-semibold px-4 py-2 rounded-xl transition-all duration-200"
                  @click="mobileMenuOpen = false"
                >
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

