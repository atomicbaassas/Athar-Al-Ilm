import { ViteSSG } from 'vite-ssg'
import { createPinia } from 'pinia'

import App from './App.vue'
import { routes, scrollBehavior, setupRouterGuards } from './router'
import { i18n, startLocale } from './i18n'
import { loadGsiScript } from './utils/loadGsiScript'
import { dock } from './utils/dock'
import { startVitals } from './utils/vitals'
import { OFFLINE_DOWNLOADS } from './utils/offlineSwitch'
import './assets/main.css'

// vite-ssg drives both the prerender (server) and the hydrated app (client)
// from this single exported factory. It creates the router + unhead instance
// itself; we only register the remaining plugins and wire Pinia state transfer.
export const createApp = ViteSSG(
  App,
  { routes, scrollBehavior },
  async ({ app, router, initialState }) => {
    // vite-ssg waits for this before mounting, so the saved language shows from the first paint.
    await startLocale()

    const pinia = createPinia()
    app.use(pinia)

    // State transfer for SSG hydration. On the server we snapshot the full
    // reactive state by reference (onServerPrefetch fills it during render). On
    // the client we restore ONLY the ssrData cache (plain JSON), so prerendered
    // content hydrates without a refetch. Client-only stores (auth, progress)
    // deliberately re-initialize fresh — progress holds a Set that wouldn't
    // survive JSON serialization, and both are per-user, not build-time data.
    if (import.meta.env.SSR) {
      initialState.pinia = pinia.state.value
    } else if (initialState.pinia?.ssrData) {
      pinia.state.value.ssrData = initialState.pinia.ssrData
    }

    // Production-only: registering in dev would fight Vite's HMR by caching
    // module scripts the dev server keeps rewriting.
    if (!import.meta.env.SSR && import.meta.env.PROD && 'serviceWorker' in navigator) {
      // The worker cannot read the switch, so its address tells it.
      const register = () => navigator.serviceWorker.register(OFFLINE_DOWNLOADS ? '/sw.js?downloads' : '/sw.js')
      // Arabic and Swahili load their words first (above), and the page may have finished by now.
      // Downloads need the worker; without them this is left as it was.
      if (OFFLINE_DOWNLOADS && document.readyState === 'complete') register()
      else window.addEventListener('load', register)
    }

    // Real visitors only: anonymous page-speed totals.
    if (!import.meta.env.SSR && import.meta.env.PROD) startVitals(router)

    // After a deploy an open tab asks for page files that no longer exist: load the
    // new version once. The time check stops a reload loop when the file is really gone.
    if (!import.meta.env.SSR) {
      window.addEventListener('vite:preloadError', (event) => {
        if (Date.now() - Number(sessionStorage.getItem('reloadedAt')) < 60000) return
        event.preventDefault()
        sessionStorage.setItem('reloadedAt', Date.now())
        window.location.reload()
      })
    }

    app.use(i18n)
    app.directive('dock', dock)

    setupRouterGuards(router)

    // Preload the Google Identity Services script once on the client so the
    // sign-in button is ready immediately instead of flashing an empty slot
    // while the script fetches after mount.
    if (!import.meta.env.SSR && typeof window !== 'undefined') {
      loadGsiScript(i18n.global.locale.value).catch(() => { /* GIS unavailable — sign-in stays email/password */ })
    }
  },
)
