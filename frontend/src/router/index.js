import { useAuthStore } from '@/stores/auth'
import { isStandalonePwa, pwaStartTarget } from '@/auth/pwaLaunch'
import { OFFLINE_DOWNLOADS } from '@/utils/offlineSwitch'

// vite-ssg creates the router (and chooses history mode) itself, so this module
// only exports the route table + a guard installer. See main.js.
export const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
  },
  {
    path: '/login',
    name: 'login',
    component: () => import('@/views/auth/LoginView.vue'),
    meta: { guestOnly: true, noindex: true },
  },
  {
    path: '/register',
    name: 'register',
    component: () => import('@/views/auth/RegisterView.vue'),
    meta: { guestOnly: true, noindex: true },
  },
  {
    path: '/forgot-password',
    name: 'forgot-password',
    component: () => import('@/views/auth/ForgotPasswordView.vue'),
    meta: { guestOnly: true, noindex: true },
  },
  {
    path: '/reset-password',
    name: 'reset-password',
    component: () => import('@/views/auth/ResetPasswordView.vue'),
    meta: { guestOnly: true, noindex: true },
  },
  {
    path: '/verify-email',
    name: 'verify-email',
    component: () => import('@/views/auth/VerifyEmailView.vue'),
    meta: { noindex: true },
  },
  {
    path: '/learn',
    name: 'curriculum',
    component: () => import('@/views/curriculum/CurriculumView.vue'),
  },
  {
    path: '/learn/:trackSlug',
    name: 'track',
    component: () => import('@/views/curriculum/TrackView.vue'),
  },
  {
    path: '/learn/:trackSlug/:subjectSlug',
    name: 'subject',
    component: () => import('@/views/curriculum/SubjectView.vue'),
  },
  {
    path: '/lesson/:lessonSlug',
    name: 'lesson',
    component: () => import('@/views/lessons/LessonView.vue'),
  },
  {
    path: '/dashboard',
    name: 'dashboard',
    component: () => import('@/views/dashboard/DashboardView.vue'),
    meta: { requiresAuth: true, noindex: true, ownHeader: true },
  },

  // Quran reader (Arabic from public/quran-text, translations via the gateway)
  // phoneBand: below 1024px the title band replaces the site header (logo and account button).
  {
    path: '/quran',
    name: 'quran',
    component: () => import('@/views/quran/QuranView.vue'),
    meta: { phoneBand: true },
  },
  {
    path: '/quran/memorise',
    name: 'quran-memorise',
    component: () => import('@/views/quran/MemoriseView.vue'),
    meta: { noindex: true, phoneBand: true },
  },
  {
    path: '/quran/dua',
    name: 'quran-dua',
    component: () => import('@/views/quran/DuaView.vue'),
    meta: { phoneBand: true },
  },
  // Only with downloads switched on; without, the address is the not-found page.
  ...(OFFLINE_DOWNLOADS
    ? [{
        path: '/quran/downloads',
        name: 'quran-downloads',
        component: () => import('@/views/quran/DownloadsView.vue'),
        meta: { noindex: true, phoneBand: true },
      }]
    : []),
  {
    path: '/hadith',
    name: 'hadith',
    component: () => import('@/views/hadith/HadithView.vue'),
    meta: { phoneBand: true },
  },

  {
    path: '/contributors',
    name: 'contributors',
    component: () => import('@/views/contributors/ContributorsView.vue'),
  },

  // Library
  {
    path: '/library',
    name: 'library',
    component: () => import('@/views/library/LibraryView.vue'),
  },
  {
    path: '/library/:slug',
    name: 'book',
    component: () => import('@/views/library/BookView.vue'),
  },

  // Videos — restricted to roles with the 'videos' section (admins/content
  // roles). Students and the public are redirected away; kept out of indexes.
  {
    path: '/videos',
    name: 'videos',
    component: () => import('@/views/videos/VideosView.vue'),
    meta: { requiresSection: 'videos', noindex: true },
  },
  {
    path: '/videos/:id',
    name: 'video',
    component: () => import('@/views/videos/VideoView.vue'),
    meta: { requiresSection: 'videos', noindex: true },
  },

  // Live launch registration — standalone full-bleed page (own chrome), indexable
  {
    path: '/launch',
    name: 'launch',
    component: () => import('@/views/launch/LaunchView.vue'),
    meta: { fullScreen: true },
  },

  // Legal (public, indexable)
  {
    path: '/privacy',
    name: 'privacy',
    component: () => import('@/views/legal/PrivacyView.vue'),
  },
  {
    path: '/terms',
    name: 'terms',
    component: () => import('@/views/legal/TermsView.vue'),
  },

  // Admin panel (all wrapped in AdminLayout). Parent requires *some* admin
  // access; each child names the section it needs (meta.section) so the guard
  // can gate per-role. Overview has no section — any admin user can see it.
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAdminAccess: true, fullScreen: true, noindex: true },
    children: [
      { path: '',                     name: 'admin',              component: () => import('@/views/admin/AdminDashboardView.vue') },
      // Create and edit forms are child routes: they open as a pop-up over the page they belong to,
      // so every form keeps its own address and the back button closes it.
      {
        path: 'curriculum', name: 'admin-curriculum', meta: { section: 'curriculum' },
        component: () => import('@/views/admin/AdminCurriculumView.vue'),
        children: [
          { path: '/admin/tracks/new', name: 'admin-track-new', component: () => import('@/views/admin/TrackEditorView.vue') },
          // Addresses from before forms opened over their track.
          { path: '/admin/subjects/:subject', name: 'admin-subject-old', component: () => import('@/views/admin/SubjectEditorView.vue') },
          { path: '/admin/lessons/:lesson', name: 'admin-lesson-old', component: () => import('@/views/admin/LessonEditorView.vue') },
        ],
      },
      { path: 'categories',          name: 'admin-categories',   meta: { section: 'curriculum' }, component: () => import('@/views/admin/AdminCategoriesView.vue') },
      {
        path: 'tracks/:slug', name: 'admin-track-detail', meta: { section: 'curriculum' },
        component: () => import('@/views/admin/AdminTrackDetailView.vue'),
        children: [
          { path: 'edit', name: 'admin-track-edit', component: () => import('@/views/admin/TrackEditorView.vue') },
          { path: 'subjects/new', name: 'admin-subject-new', component: () => import('@/views/admin/SubjectEditorView.vue') },
          { path: 'subjects/:subject', name: 'admin-subject-edit', component: () => import('@/views/admin/SubjectEditorView.vue') },
          { path: 'lessons/new', name: 'admin-lesson-new', component: () => import('@/views/admin/LessonEditorView.vue') },
          { path: 'lessons/:lesson', name: 'admin-lesson-edit', component: () => import('@/views/admin/LessonEditorView.vue') },
        ],
      },
      {
        path: 'library', name: 'admin-library', meta: { section: 'library' },
        component: () => import('@/views/admin/AdminLibraryView.vue'),
        children: [
          { path: 'new', name: 'admin-book-new', component: () => import('@/views/admin/AdminBookEditorView.vue') },
          { path: ':slug', name: 'admin-book-edit', component: () => import('@/views/admin/AdminBookEditorView.vue') },
        ],
      },
      { path: 'analytics',     name: 'admin-analytics',   meta: { section: 'analytics' },  component: () => import('@/views/admin/AdminAnalyticsView.vue') },
      { path: 'users',         name: 'admin-users',       meta: { section: 'users' },      component: () => import('@/views/admin/AdminUsersView.vue') },
      { path: 'users/:id',     name: 'admin-user-detail', meta: { section: 'users' },      component: () => import('@/views/admin/AdminUserDetailView.vue') },
      { path: 'roles',         name: 'admin-roles',       meta: { section: 'roles' },      component: () => import('@/views/admin/AdminRolesView.vue') },
      { path: 'registrations', name: 'admin-registrations', meta: { section: 'registrations' }, component: () => import('@/views/admin/AdminRegistrationsView.vue') },
      { path: 'languages',     name: 'admin-translations', meta: { section: 'translations' }, component: () => import('@/views/admin/AdminTranslationsView.vue') },
      { path: 'announcements', name: 'admin-announcements', meta: { section: 'announcements' }, component: () => import('@/views/admin/AdminAnnouncementsView.vue') },
      { path: 'features',      name: 'admin-features',      meta: { section: 'features' },      component: () => import('@/views/admin/AdminFeatureFlagsView.vue') },
      { path: 'feedback',      name: 'admin-feedback',      meta: { section: 'feedback' },      component: () => import('@/views/admin/AdminFeedbackView.vue') },
      { path: 'badges',        name: 'admin-badges',        meta: { section: 'badges' },        component: () => import('@/views/admin/AdminBadgesView.vue') },
      { path: 'email/campaigns', name: 'admin-email-campaigns', meta: { section: 'email' }, component: () => import('@/views/admin/AdminEmailCampaignsView.vue') },
      { path: 'email/templates', name: 'admin-email-templates', meta: { section: 'email' }, component: () => import('@/views/admin/AdminEmailTemplatesView.vue') },
      { path: 'email/settings',  name: 'admin-email-settings',  meta: { section: 'email' }, component: () => import('@/views/admin/AdminEmailSettingsView.vue') },
      { path: 'automations',   name: 'admin-automations',   meta: { section: 'automations' }, component: () => import('@/views/admin/AdminAutomationsView.vue') },
      { path: 'integrations',  name: 'admin-integrations',  meta: { requiresAdminRole: true }, component: () => import('@/views/admin/AdminIntegrationsView.vue') },
    ],
  },

  // Old/mistyped path — bookmarks used /curriculum; app route is /learn.
  { path: '/curriculum', redirect: '/learn' },

  // Unknown URLs currently fall through to the homepage shell (200 + home
  // canonical). This route lets the rendered app noindex them. Not prerendered.
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { noindex: true },
  },
]

// Hadith opens screens through the query, so going back restores the list position.
// Paging between narrations (only `id` or `n` changes) stays where the reader is.
const paging = (to, from) =>
  ['mode', 'cat', 'book', 'topic'].every(key => to.query[key] === from.query[key])
  && Boolean(to.query.id || to.query.n)

// The Quran reader rewrites its query as it recites and shares: within one surah and page it stays put.
const sameReading = (to, from) =>
  to.path === '/quran' && from.path === '/quran' && ['surah', 'page'].every(key => to.query[key] === from.query[key])

export const scrollBehavior = (to, from, savedPosition) => {
  // Back to the Quran's surah list (no surah in the address) returns to the row it was left at.
  if (to.path === '/quran' && !to.query.surah && savedPosition) return savedPosition
  if (to.path !== '/hadith') return sameReading(to, from) ? false : { top: 0 }
  if (savedPosition) return savedPosition
  return from.path === '/hadith' && paging(to, from) ? false : { top: 0 }
}

// Auth guards. Installed by main.js after Pinia is registered. During SSG
// prerender there is no auth state and we never want build-time redirects, so
// the guard is a no-op on the server.
export function setupRouterGuards(router) {
  router.beforeEach(async (to, _from, next) => {
    if (import.meta.env.SSR) return next()
    const auth = useAuthStore()

    // Installed PWA opening on the home page goes straight to learning or login.
    // Deep links (e.g. a shared Quran link) are left alone.
    if (!_from.name && isStandalonePwa()) {
      const target = pwaStartTarget(to.path, auth.isLoggedIn)
      if (target) return next(target)
    }

    // On a hard load/refresh the token exists but the profile (and its sections)
    // isn't fetched yet — load it before deciding, so admin refreshes and
    // guestOnly → role home resolve correctly.
    const needsProfile = to.meta.requiresAdminAccess || to.meta.requiresAuth || to.meta.requiresSection || to.meta.guestOnly
    let profileFailed = false
    if (auth.isLoggedIn && !auth.user && needsProfile) {
      try {
        await auth.fetchUser()
      } catch (err) {
        if (err?.response?.status === 401) {
          await auth.logout()
          return next({ name: 'login', query: { redirect: to.fullPath } })
        }
        // Network/5xx: keep the session, but don't render a protected page without a profile.
        profileFailed = true
      }
    }

    if (profileFailed && (to.meta.requiresAdminAccess || to.meta.requiresAuth || to.meta.requiresSection)) {
      return next({ name: 'home' })
    }

    // Section-gated public routes (e.g. Videos is admin/content-roles only).
    // Students and logged-out visitors are sent home.
    if (to.meta.requiresSection && !auth.can(to.meta.requiresSection)) {
      return next({ name: 'home' })
    }

    if (to.meta.requiresAdminAccess) {
      if (!auth.isLoggedIn) return next({ name: 'login', query: { redirect: to.fullPath } })
      if (!auth.hasAdminAccess) return next({ name: 'home' })
      // Superadmin-only children (integration secrets).
      if (to.meta.requiresAdminRole && auth.user?.role !== 'admin') return next({ name: 'admin' })
      // Lacks the specific section for this child → send to the admin overview.
      if (to.meta.section && !auth.can(to.meta.section)) return next({ name: 'admin' })
    } else if (to.meta.requiresAuth && !auth.isLoggedIn) {
      return next({ name: 'login', query: { redirect: to.fullPath } })
    } else if (to.meta.guestOnly && auth.isLoggedIn) {
      return next(auth.hasAdminAccess ? { name: 'admin' } : { name: 'dashboard' })
    }
    next()
  })
}
