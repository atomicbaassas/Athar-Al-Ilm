import { reactive } from 'vue'

const STUDIO_SURFACE_STORAGE_KEY = 'athar-quran-studio-surface'
const ALLOWED = new Set(['inline', 'fullscreen', 'mini'])
const DEFAULTS = { learn: 'inline', listen: 'fullscreen' }

function allowedValue(tab, value) {
  return ALLOWED.has(value) ? value : DEFAULTS[tab]
}

function readStored() {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return { ...DEFAULTS }
    const raw = globalThis.sessionStorage.getItem(STUDIO_SURFACE_STORAGE_KEY)
    if (!raw) return { ...DEFAULTS }
    const parsed = JSON.parse(raw)
    return {
      learn: allowedValue('learn', parsed?.learn),
      listen: allowedValue('listen', parsed?.listen),
    }
  } catch {
    return { ...DEFAULTS }
  }
}

export const studioSurface = reactive({
  learn: 'inline',
  listen: 'fullscreen',
  ...readStored(),
})

export function setStudioSurface(tab, value) {
  if (tab !== 'learn' && tab !== 'listen') return
  studioSurface[tab] = allowedValue(tab, value)
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return
    globalThis.sessionStorage.setItem(STUDIO_SURFACE_STORAGE_KEY, JSON.stringify({
      learn: studioSurface.learn,
      listen: studioSurface.listen,
    }))
  } catch {
    // Storage full or blocked: state still lives in memory for this tab session.
  }
}
