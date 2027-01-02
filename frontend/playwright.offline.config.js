// The browser test of Quran downloads, on its own build with the switch on (e2e/vite.downloads.config.js).
import { defineConfig } from '@playwright/test'
import base from './playwright.config.js'

const ORIGIN = 'http://127.0.0.1:4175'
const SITE = '--config e2e/vite.downloads.config.js'

export default defineConfig({
  ...base,
  testIgnore: [],
  testMatch: 'offlineDownload.spec.js',
  use: {
    ...base.use,
    baseURL: ORIGIN,
    serviceWorkers: 'allow',
    // Only this machine can be reached, by the service worker too.
    proxy: { server: 'http://127.0.0.1:9', bypass: '127.0.0.1' },
  },
  webServer: {
    command: `npx vite-ssg build ${SITE} && npx vite preview ${SITE} --host 127.0.0.1 --port 4175 --strictPort`,
    url: ORIGIN,
    reuseExistingServer: false,
    timeout: 180000,
    env: { SSG_ORIGIN: 'http://127.0.0.1:9', SSG_ALLOW_FALLBACK: '1', VITE_PROXY_TARGET: 'http://127.0.0.1:9', VITE_ATHAR_GATEWAY: 'http://127.0.0.1:9', VITE_MEDIA_TARGET: 'http://127.0.0.1:9' },
  },
})
