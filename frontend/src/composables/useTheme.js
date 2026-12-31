import { ref } from 'vue'

const KEY = 'theme'
const theme = ref('light')
let lightOnly = false

const deviceDark = () => window.matchMedia?.('(prefers-color-scheme: dark)')
const saved = () => {
  try { return localStorage.getItem(KEY) } catch { return null }
}

function apply() {
  const chosen = saved() || (deviceDark()?.matches ? 'dark' : 'light')
  theme.value = lightOnly ? 'light' : chosen
  document.documentElement.dataset.theme = theme.value
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme.value === 'dark' ? '#070E22' : '#061238')
}

// index.html already set data-theme before first paint. This runs after hydration, so the
// prerendered header and the first client render agree.
export function startTheme() {
  apply()
  deviceDark()?.addEventListener?.('change', apply)
}

/** Admin pages stay light whatever the visitor chose. */
export function setLightOnly(on) {
  lightOnly = on
  apply()
}

export function useTheme() {
  return {
    theme,
    toggle() {
      try { localStorage.setItem(KEY, theme.value === 'dark' ? 'light' : 'dark') } catch { /* private mode */ }
      apply()
    },
  }
}
