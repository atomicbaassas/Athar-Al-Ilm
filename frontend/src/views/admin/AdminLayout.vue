<template>
  <div class="flex h-[100dvh] overflow-hidden bg-gray-50">

    <!-- Mobile top bar -->
    <div class="fixed top-0 left-0 right-0 z-30 flex items-center h-14 px-4 bg-[#0c0c0e] md:hidden">
      <button v-tooltip.top="'Open admin menu'"
        @click="sidebarOpen = true"
        aria-label="Open admin menu"
        class="min-h-11 min-w-11 w-11 h-11 -ml-2 inline-flex items-center justify-center rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
      >
        <Menu class="w-5 h-5" aria-hidden="true" />
      </button>
      <RouterLink to="/admin" class="ms-3 py-3 text-white font-semibold text-sm tracking-wide">أثر العلم <span class="text-white/40 font-normal">Admin</span></RouterLink>
    </div>

    <!-- Mobile backdrop -->
    <Transition name="fade">
      <div v-if="sidebarOpen" class="fixed inset-0 z-40 bg-black/60 md:hidden" @click="sidebarOpen = false" />
    </Transition>

    <!-- Sidebar -->
    <Transition name="slide">
      <aside
        v-show="sidebarOpen || !isMobile"
        class="fixed md:static z-50 flex flex-col h-full w-60 shrink-0 bg-[#0c0c0e]"
        :class="{ 'hidden md:flex': !sidebarOpen && isMobile }"
      >
        <!-- Logo -->
        <div class="flex items-center h-16 px-5 border-b border-white/5 shrink-0">
          <RouterLink to="/admin" class="flex items-center gap-2" @click="sidebarOpen = false">
            <span class="text-white font-semibold text-lg tracking-tight">أثر العلم</span>
            <span class="text-white/30 text-sm font-normal">Admin</span>
          </RouterLink>
        </div>

        <!-- Nav -->
        <nav class="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <!-- Overview -->
          <RouterLink
            to="/admin"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('overview') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <LayoutGrid class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Overview
          </RouterLink>

          <!-- Curriculum -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-curriculum' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('curriculum') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <BookOpen class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Curriculum
          </RouterLink>

          <!-- Categories -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-categories' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('categories') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <LayoutTemplate class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Categories
          </RouterLink>

          <!-- Library -->
          <RouterLink
            v-if="auth.can('library')"
            :to="{ name: 'admin-library' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('library') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Book class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Library
          </RouterLink>

          <!-- Users -->
          <RouterLink
            v-if="auth.can('users')"
            :to="{ name: 'admin-users' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('users') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Users class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Users
          </RouterLink>

          <!-- Registrations -->
          <RouterLink
            v-if="auth.can('registrations')"
            :to="{ name: 'admin-registrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('registrations') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Inbox class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Registrations
          </RouterLink>

          <!-- Analytics -->
          <RouterLink
            v-if="auth.can('analytics')"
            :to="{ name: 'admin-analytics' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('analytics') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <ChartColumn class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Analytics
          </RouterLink>

          <!-- Languages (AI translation) -->
          <RouterLink
            v-if="auth.can('translations')"
            :to="{ name: 'admin-translations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('translations') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Languages class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Languages
          </RouterLink>

          <!-- Announcements (pop-up modals) -->
          <RouterLink
            v-if="auth.can('announcements')"
            :to="{ name: 'admin-announcements' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('announcements') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Megaphone class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Announcements
          </RouterLink>

          <!-- Track Feedback -->
          <RouterLink
            v-if="auth.can('feedback')"
            :to="{ name: 'admin-feedback' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('feedback') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <MessageSquare class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Feedback
          </RouterLink>

          <!-- Badges & Rewards -->
          <RouterLink
            v-if="auth.can('badges')"
            :to="{ name: 'admin-badges' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('badges') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Award class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Badges
          </RouterLink>

          <!-- Email Marketing (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-campaigns' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-campaigns') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Mail class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Email Campaigns
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-templates' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-templates') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <PanelsTopLeft class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Email Templates
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-settings' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('email-settings') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Settings class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Email Settings
          </RouterLink>

          <!-- Email Automation (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('automations') && features.isEnabled('email_automation')"
            :to="{ name: 'admin-automations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('automations') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Zap class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Automation
          </RouterLink>

          <!-- Feature Flags -->
          <RouterLink
            v-if="auth.can('features')"
            :to="{ name: 'admin-features' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('features') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <SlidersVertical class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Feature Flags
          </RouterLink>

          <!-- Roles & Permissions -->
          <RouterLink
            v-if="auth.can('roles')"
            :to="{ name: 'admin-roles' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('roles') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <ShieldCheck class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Roles
          </RouterLink>

          <!-- Integrations (superadmin only) -->
          <RouterLink
            v-if="auth.user?.role === 'admin'"
            :to="{ name: 'admin-integrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-lg text-sm transition-colors"
            :class="isActive('integrations') ? 'bg-[#0B3D2E] text-white font-medium' : 'text-white/50 hover:text-white hover:bg-white/5'"
            @click="sidebarOpen = false"
          >
            <Link2 class="w-4 h-4 shrink-0" :stroke-width="1.75" aria-hidden="true" />
            Integrations
          </RouterLink>
        </nav>

        <!-- Divider -->
        <div class="mx-3 border-t border-white/5" />

        <!-- Bottom -->
        <div class="p-4 space-y-3 shrink-0">
          <RouterLink to="/" class="flex min-h-11 items-center gap-2 text-xs text-white/30 hover:text-white/60 transition-colors">
            Visit site
          </RouterLink>
          <div v-if="auth.user" class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded-full bg-[#0B3D2E]/30 flex items-center justify-center text-[#0B3D2E] text-xs font-semibold shrink-0">
              {{ auth.user.full_name?.charAt(0)?.toUpperCase() || auth.user.email?.charAt(0)?.toUpperCase() }}
            </div>
            <div class="min-w-0">
              <p class="text-white/50 text-xs truncate">{{ auth.user.email }}</p>
              <p class="text-white/25 text-xs capitalize">{{ auth.user.role }}</p>
            </div>
          </div>
          <button @click="handleLogout" class="flex min-h-11 items-center gap-2 text-xs text-white/25 hover:text-red-400 transition-colors w-full">
            <LogOut class="w-3.5 h-3.5" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </Transition>

    <!-- Main content -->
    <main class="flex-1 overflow-y-auto bg-gray-50 pt-14 md:pt-0">
      <RouterView />
    </main>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  Award, Book, BookOpen, ChartColumn, Inbox, Languages, LayoutGrid,
  LayoutTemplate, Link2, LogOut, Mail, Megaphone, Menu, MessageSquare,
  PanelsTopLeft, Settings, ShieldCheck, SlidersVertical, Users, Zap,
} from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useFeaturesStore } from '@/stores/features'

const route    = useRoute()
const router   = useRouter()
const auth     = useAuthStore()
const features = useFeaturesStore()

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
</style>
