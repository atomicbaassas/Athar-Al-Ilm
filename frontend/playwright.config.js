import { defineConfig, devices } from '@playwright/test'

const ORIGIN = 'http://127.0.0.1:4174'
// A dead address for the preview proxies, so a request the mocks miss cannot reach the live site.
const NOWHERE = 'http://127.0.0.1:9'

const browsers = { chromium: devices['Desktop Chrome'], webkit: devices['Desktop Safari'] }
const sizes = [{ width: 360, height: 780 }, { width: 1440, height: 900 }]

export default defineConfig({
  testDir: './e2e',
  // Needs its own build: playwright.offline.config.js.
  testIgnore: 'offlineDownload.spec.js',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['line'], ['html', { open: 'never' }]] : 'list',
  expect: { timeout: 10000 },
  use: {
    baseURL: ORIGIN,
    // A stored service worker would answer before the mocks and could serve old files.
    serviceWorkers: 'block',
    locale: 'en-US',
    timezoneId: 'Africa/Dar_es_Salaam',
    // A half-faded block reads as low contrast.
    contextOptions: { reducedMotion: 'reduce' },
  },
  projects: Object.entries(browsers).flatMap(([name, device]) => sizes.map((viewport) => ({
    name: `${name}-${viewport.width}`,
    use: { ...device, viewport },
  }))),
  webServer: {
    command: 'npx vite preview --host 127.0.0.1 --port 4174 --strictPort',
    url: ORIGIN,
    reuseExistingServer: false,
    env: { VITE_PROXY_TARGET: NOWHERE, VITE_ATHAR_GATEWAY: NOWHERE, VITE_MEDIA_TARGET: NOWHERE },
  },
})
