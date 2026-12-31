<template>
  <div class="admin-area flex h-[100dvh] overflow-hidden bg-page">

    <!-- Mobile top bar -->
    <div class="fixed top-0 start-0 end-0 z-30 flex items-center h-14 px-4 bg-side-menu md:hidden">
      <button v-tooltip.top="t('admin.layout.openMenu')"
        @click="sidebarOpen = true"
        :aria-label="t('admin.layout.openMenu')"
        class="min-h-11 min-w-11 w-11 h-11 -ms-2 inline-flex items-center justify-center rounded-lg text-on-band hover:text-white hover:bg-white/10 transition-colors"
      >
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M3 12h18M3 6h18M3 18h18"/>
        </svg>
      </button>
      <RouterLink to="/admin" class="ms-3 py-3 text-white font-semibold text-sm tracking-wide">أثر العلم <span class="text-on-band font-normal">{{ t('admin.layout.admin') }}</span></RouterLink>
    </div>

    <!-- Mobile backdrop -->
    <Transition name="fade">
      <div v-if="sidebarOpen" class="fixed inset-0 z-40 bg-black/60 md:hidden" @click="sidebarOpen = false" />
    </Transition>

    <!-- Sidebar -->
    <Transition name="slide">
      <aside
        v-show="sidebarOpen || !isMobile"
        class="fixed md:static top-0 start-0 z-50 flex flex-col h-full w-60 shrink-0 bg-side-menu"
        :class="{ 'hidden md:flex': !sidebarOpen && isMobile }"
      >
        <!-- Logo -->
        <div class="flex items-center h-16 px-5 border-b border-white/15 shrink-0">
          <RouterLink to="/admin" class="flex items-center gap-2" @click="sidebarOpen = false">
            <span class="text-white font-semibold text-lg tracking-tight">أثر العلم</span>
            <span class="text-on-band text-sm font-normal">{{ t('admin.layout.admin') }}</span>
          </RouterLink>
        </div>

        <!-- Nav -->
        <nav class="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <!-- Overview -->
          <RouterLink
            to="/admin"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('overview') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>
            </svg>
            {{ t('admin.layout.overview') }}
          </RouterLink>

          <!-- Curriculum -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-curriculum' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('curriculum') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>
            </svg>
            {{ t('admin.layout.curriculum') }}
          </RouterLink>

          <!-- Categories -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-categories' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('categories') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4h16v4H4zM4 12h7v8H4zM14 12h6v8h-6z"/>
            </svg>
            {{ t('admin.layout.categories') }}
          </RouterLink>

          <!-- Library -->
          <RouterLink
            v-if="auth.can('library')"
            :to="{ name: 'admin-library' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('library') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/>
            </svg>
            {{ t('admin.layout.library') }}
          </RouterLink>

          <!-- Users -->
          <RouterLink
            v-if="auth.can('users')"
            :to="{ name: 'admin-users' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('users') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
            </svg>
            {{ t('admin.layout.users') }}
          </RouterLink>

          <!-- Registrations -->
          <RouterLink
            v-if="auth.can('registrations')"
            :to="{ name: 'admin-registrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('registrations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7M3 7l9 6 9-6M3 7l2-3h14l2 3"/>
            </svg>
            {{ t('admin.layout.registrations') }}
          </RouterLink>

          <!-- Analytics -->
          <RouterLink
            v-if="auth.can('analytics')"
            :to="{ name: 'admin-analytics' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('analytics') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 20V10M12 20V4M6 20v-6"/>
            </svg>
            {{ t('admin.layout.analytics') }}
          </RouterLink>

          <!-- Languages (AI translation) -->
          <RouterLink
            v-if="auth.can('translations')"
            :to="{ name: 'admin-translations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('translations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="m5 8 6 6"/><path d="m4 14 6-6 2-3"/><path d="M2 5h12"/><path d="M7 2h1"/><path d="m22 22-5-10-5 10"/><path d="M14 18h6"/>
            </svg>
            {{ t('admin.layout.languages') }}
          </RouterLink>

          <!-- Announcements (pop-up modals) -->
          <RouterLink
            v-if="auth.can('announcements')"
            :to="{ name: 'admin-announcements' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('announcements') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M10.1 2.18a9.93 9.93 0 0 1 3.8 0"/><path d="M5.6 4.6a10 10 0 0 1 12.8 0"/><path d="M3 9a14 14 0 0 1 18 0"/><path d="M12 18h.01"/><path d="M8.5 13.5a5 5 0 0 1 7 0"/>
            </svg>
            {{ t('admin.layout.announcements') }}
          </RouterLink>

          <!-- Track Feedback -->
          <RouterLink
            v-if="auth.can('feedback')"
            :to="{ name: 'admin-feedback' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('feedback') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            {{ t('admin.layout.feedback') }}
          </RouterLink>

          <!-- Badges & Rewards -->
          <RouterLink
            v-if="auth.can('badges')"
            :to="{ name: 'admin-badges' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('badges') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>
            </svg>
            {{ t('admin.layout.badges') }}
          </RouterLink>

          <!-- Email Marketing (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-campaigns' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-campaigns') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
            {{ t('admin.layout.emailCampaigns') }}
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-templates' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-templates') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4h16v16H4z"/><path d="M4 9h16M9 9v11"/>
            </svg>
            {{ t('admin.layout.emailTemplates') }}
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-settings' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-settings') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
            </svg>
            {{ t('admin.layout.emailSettings') }}
          </RouterLink>

          <!-- Email Automation (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('automations') && features.isEnabled('email_automation')"
            :to="{ name: 'admin-automations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('automations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>
            </svg>
            {{ t('admin.layout.automation') }}
          </RouterLink>

          <!-- Feature Flags -->
          <RouterLink
            v-if="auth.can('features')"
            :to="{ name: 'admin-features' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('features') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>
            </svg>
            {{ t('admin.layout.featureFlags') }}
          </RouterLink>

          <!-- Roles & Permissions -->
          <RouterLink
            v-if="auth.can('roles')"
            :to="{ name: 'admin-roles' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('roles') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>
            </svg>
            {{ t('admin.layout.roles') }}
          </RouterLink>

          <!-- Integrations (superadmin only) -->
          <RouterLink
            v-if="auth.user?.role === 'admin'"
            :to="{ name: 'admin-integrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('integrations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
              <path d="M15 7h2a5 5 0 0 1 0 10h-2"/><path d="M9 17H7A5 5 0 0 1 7 7h2"/><line x1="8" y1="12" x2="16" y2="12"/>
            </svg>
            {{ t('admin.layout.integrations') }}
          </RouterLink>
        </nav>

        <!-- Divider -->
        <div class="mx-3 border-t border-white/15" />

        <!-- Bottom -->
        <div class="p-4 space-y-3 shrink-0">
          <LanguageSelect on-band />
          <RouterLink to="/" class="flex min-h-11 items-center gap-2 text-xs text-on-band hover:text-white transition-colors">
            {{ t('admin.layout.visitSite') }}
          </RouterLink>
          <div v-if="auth.user" class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded-full bg-highlight flex items-center justify-center text-on-highlight text-xs font-semibold shrink-0">
              {{ auth.user.full_name?.charAt(0)?.toUpperCase() || auth.user.email?.charAt(0)?.toUpperCase() }}
            </div>
            <div class="min-w-0">
              <p class="text-on-band text-xs truncate">{{ auth.user.email }}</p>
              <p class="text-on-band text-xs capitalize">{{ auth.user.role }}</p>
            </div>
          </div>
          <button @click="handleLogout" class="flex min-h-11 items-center gap-2 text-xs text-on-band hover:text-white transition-colors w-full">
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            {{ t('admin.layout.signOut') }}
          </button>
        </div>
      </aside>
    </Transition>

    <!-- Main content -->
    <main class="flex-1 overflow-y-auto bg-page pt-14 md:pt-0">
      <RouterView />
    </main>

  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import '@/i18n/admin'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useFeaturesStore } from '@/stores/features'
import LanguageSelect from '@/components/common/LanguageSelect.vue'

const route    = useRoute()
const router   = useRouter()
const auth     = useAuthStore()
const features = useFeaturesStore()
const { t } = useI18n()

const sidebarOpen = ref(false)
const isMobile    = ref(false)

function checkMobile() {
  isMobile.value = window.innerWidth < 768
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})
onUnmounted(() => window.removeEventListener('resize', checkMobile))

function isActive(section) {
  const p = route.path
  if (section === 'overview')   return p === '/admin'
  if (section === 'curriculum') return p.startsWith('/admin/curriculum') || p.startsWith('/admin/tracks') || p.startsWith('/admin/subjects') || p.startsWith('/admin/lessons')
  if (section === 'categories') return p.startsWith('/admin/categories')
  if (section === 'library')    return p.startsWith('/admin/library')
  if (section === 'users')      return p.startsWith('/admin/users')
  if (section === 'registrations') return p.startsWith('/admin/registrations')
  if (section === 'analytics')  return p.startsWith('/admin/analytics')
  if (section === 'roles')      return p.startsWith('/admin/roles')
  if (section === 'translations') return p.startsWith('/admin/languages')
  if (section === 'announcements') return p.startsWith('/admin/announcements')
  if (section === 'features')   return p.startsWith('/admin/features')
  if (section === 'feedback')   return p.startsWith('/admin/feedback')
  if (section === 'badges')     return p.startsWith('/admin/badges')
  if (section === 'email-campaigns') return p.startsWith('/admin/email/campaigns')
  if (section === 'email-templates') return p.startsWith('/admin/email/templates')
  if (section === 'email-settings')  return p.startsWith('/admin/email/settings')
  if (section === 'automations') return p.startsWith('/admin/automations')
  if (section === 'integrations') return p.startsWith('/admin/integrations')
  return false
}

function handleLogout() {
  auth.logout()
  router.push({ name: 'home' })
}
</script>

<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity 0.2s; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.slide-enter-active, .slide-leave-active { transition: transform 0.25s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(-100%); }
[dir="rtl"] .slide-enter-from, [dir="rtl"] .slide-leave-to { transform: translateX(100%); }
</style>
