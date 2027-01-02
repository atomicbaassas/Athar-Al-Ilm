<template>
  <div class="admin-area flex h-[100dvh] overflow-hidden bg-page">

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
        <!-- Same height, colour and line as the bar beside it. -->
        <div class="flex h-16 shrink-0 items-center border-b border-white/15 px-5">
          <BrandLockup on-band to="/admin" @click="sidebarOpen = false" />
        </div>

        <!-- Nav -->
        <nav class="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <!-- Overview -->
          <RouterLink
            to="/admin"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('overview') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-th-large text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.overview') }}
          </RouterLink>

          <!-- Curriculum -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-curriculum' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('curriculum') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-book text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.curriculum') }}
          </RouterLink>

          <!-- Categories -->
          <RouterLink
            v-if="auth.can('curriculum')"
            :to="{ name: 'admin-categories' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('categories') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-tags text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.categories') }}
          </RouterLink>

          <!-- Library -->
          <RouterLink
            v-if="auth.can('library')"
            :to="{ name: 'admin-library' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('library') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-folder text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.library') }}
          </RouterLink>

          <!-- Users -->
          <RouterLink
            v-if="auth.can('users')"
            :to="{ name: 'admin-users' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('users') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-users text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.users') }}
          </RouterLink>

          <!-- Registrations -->
          <RouterLink
            v-if="auth.can('registrations')"
            :to="{ name: 'admin-registrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('registrations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-user-plus text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.registrations') }}
          </RouterLink>

          <!-- Analytics -->
          <RouterLink
            v-if="auth.can('analytics')"
            :to="{ name: 'admin-analytics' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('analytics') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-chart-bar text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.analytics') }}
          </RouterLink>

          <!-- Languages (AI translation) -->
          <RouterLink
            v-if="auth.can('translations')"
            :to="{ name: 'admin-translations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('translations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-language text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.languages') }}
          </RouterLink>

          <!-- Announcements (pop-up modals) -->
          <RouterLink
            v-if="auth.can('announcements')"
            :to="{ name: 'admin-announcements' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('announcements') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-megaphone text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.announcements') }}
          </RouterLink>

          <!-- Track Feedback -->
          <RouterLink
            v-if="auth.can('feedback')"
            :to="{ name: 'admin-feedback' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('feedback') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-comments text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.feedback') }}
          </RouterLink>

          <!-- Badges & Rewards -->
          <RouterLink
            v-if="auth.can('badges')"
            :to="{ name: 'admin-badges' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('badges') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-star text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.badges') }}
          </RouterLink>

          <!-- Email Marketing (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-campaigns' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('email-campaigns') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-send text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.emailCampaigns') }}
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-templates' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('email-templates') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-file-edit text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.emailTemplates') }}
          </RouterLink>
          <RouterLink
            v-if="auth.can('email') && features.isEnabled('email_marketing')"
            :to="{ name: 'admin-email-settings' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('email-settings') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-envelope text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.emailSettings') }}
          </RouterLink>

          <!-- Email Automation (dark-launched behind its own flag) -->
          <RouterLink
            v-if="auth.can('automations') && features.isEnabled('email_automation')"
            :to="{ name: 'admin-automations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('automations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-bolt text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.automation') }}
          </RouterLink>

          <!-- Feature Flags -->
          <RouterLink
            v-if="auth.can('features')"
            :to="{ name: 'admin-features' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('features') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-sliders-h text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.featureFlags') }}
          </RouterLink>

          <!-- Roles & Permissions -->
          <RouterLink
            v-if="auth.can('roles')"
            :to="{ name: 'admin-roles' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('roles') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-shield text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.roles') }}
          </RouterLink>

          <!-- Integrations (superadmin only) -->
          <RouterLink
            v-if="auth.user?.role === 'admin'"
            :to="{ name: 'admin-integrations' }"
            class="flex items-center gap-2.5 px-3 py-2.5 min-h-11 rounded-control text-sm transition-colors"
            :class="isActive('integrations') ? 'bg-highlight text-on-highlight font-medium' : 'text-on-band hover:text-white hover:bg-white/10'"
            @click="sidebarOpen = false"
          >
            <i class="pi pi-link text-base shrink-0" aria-hidden="true" />
            {{ t('admin.layout.integrations') }}
          </RouterLink>
        </nav>
      </aside>
    </Transition>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="flex h-16 shrink-0 items-center gap-2 border-b border-white/15 bg-side-menu px-gutter">
        <button
          type="button"
          class="-ms-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-on-band hover:bg-white/10 hover:text-white md:hidden"
          :aria-label="t('admin.layout.openMenu')"
          :aria-expanded="sidebarOpen"
          @click="sidebarOpen = true"
        >
          <i class="pi pi-bars text-xl" aria-hidden="true" />
        </button>
        <BrandLockup on-band to="/admin" class="md:hidden" />
        <AdminMenu
          v-if="auth.user"
          class="ms-auto"
          trigger-class="inline-flex min-h-11 min-w-11 items-center justify-center gap-2.5 rounded-full px-1.5 text-sm font-medium text-white hover:bg-white/10"
        >
          <template #trigger>
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-highlight font-semibold text-on-highlight" aria-hidden="true">{{ initial }}</span>
            <span class="sr-only sm:not-sr-only sm:max-w-40 sm:truncate">{{ firstName }}</span>
            <span class="sr-only">{{ t('admin.layout.account') }}</span>
            <i class="pi pi-chevron-down hidden text-xs sm:block" aria-hidden="true" />
          </template>
          <div class="border-b border-divider px-3 pb-3 pt-2" @click.stop>
            <p class="truncate text-sm font-medium text-heading">{{ auth.user.full_name || auth.user.email }}</p>
            <p class="truncate text-xs">{{ auth.user.email }}</p>
            <LanguageSelect class="mt-3 w-full" />
          </div>
          <AdminMenuItem class="mt-1.5" to="/" icon="pi-external-link">{{ t('admin.layout.visitSite') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-sign-out" @click="handleLogout">{{ t('admin.layout.signOut') }}</AdminMenuItem>
        </AdminMenu>
      </header>
      <main class="min-h-0 flex-1 overflow-y-auto bg-page">
        <RouterView />
      </main>
    </div>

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
import BrandLockup from '@/components/common/BrandLockup.vue'
import AdminMenu from '@/components/admin/AdminMenu.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'

const route    = useRoute()
const router   = useRouter()
const auth     = useAuthStore()
const features = useFeaturesStore()
const { t } = useI18n()

const displayName = computed(() => auth.user?.full_name || auth.user?.email || '')
const firstName = computed(() => displayName.value.split(' ')[0])
const initial = computed(() => displayName.value.charAt(0).toUpperCase())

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
