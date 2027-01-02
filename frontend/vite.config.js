import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'
import { configDefaults } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath, URL } from 'node:url'
import { includedRoutes } from './src/ssg/includedRoutes.js'
import { offlineShell } from './scripts/offlineShell.js'

// `vite preview` answers /quran with the home file; nginx serves quran/index.html. Do the same.
const prerenderedPages = {
  name: 'prerendered-pages',
  configurePreviewServer(server) {
    const { outDir } = server.config.build
    server.middlewares.use((req, _res, next) => {
      const [path, query] = req.url.split('?')
      if (path !== '/' && !path.includes('.') && existsSync(`${outDir}${path}/index.html`)) {
        req.url = `${path}/index.html${query ? `?${query}` : ''}`
      }
      next()
    })
  },
}

export default defineConfig({
  plugins: [vue(), tailwindcss(), prerenderedPages, offlineShell()],
  // e2e/ belongs to Playwright.
  test: { exclude: [...configDefaults.exclude, 'e2e/**'] },
  define: {
    __VUE_I18N_FULL_INSTALL__: true,
    __VUE_I18N_LEGACY_API__: false,
    __INTLIFY_PROD_DEVTOOLS__: false,
    // Absolute API base used only during SSG prerender (Node has no relative
    // URL host). The browser keeps using the relative VITE_API_BASE_URL.
    __SSG_API_BASE__: JSON.stringify(
      `${process.env.SSG_ORIGIN || 'https://atharulilm.or.tz'}/api/v1`,
    ),
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://backend:8000',
        changeOrigin: true,
      },
      // Practice / Salafi JSON via local athar-gateway
      '/athar': {
        target: process.env.VITE_ATHAR_GATEWAY || 'http://127.0.0.1:9091',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/athar/, '') || '/',
      },
      '/media/lessons': {
        target: process.env.VITE_MEDIA_TARGET || 'https://atharulilm.or.tz',
        changeOrigin: true,
      },
    },
  },
  // vite-ssg: prerender each public route to static HTML. Route list comes from
  // the production sitemap (see src/ssg/includedRoutes.js). 'nested' emits
  // <route>/index.html so nginx can serve deep links directly.
  ssgOptions: {
    dirStyle: 'nested',
    formatting: 'minify',
    includedRoutes,
    // Each page's onServerPrefetch hits the live API at build time. Cap how many
    // render in parallel so we don't fire a burst of concurrent requests that
    // the API (or build network) drops — which would silently ship empty pages.
    concurrency: 4,
    // Lets index.html notice when nginx serves the home file for a page that is not prerendered.
    onPageRendered: (route, html) => html.replace('<html', `<html data-page="${route}"`),
  },
})
