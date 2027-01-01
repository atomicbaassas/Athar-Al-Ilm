import { createI18n } from 'vue-i18n'
import en from './en.json'

// During SSG prerender there is no window/document/localStorage. Guard every
// browser access so the i18n module can be imported on the server. The static
// HTML is built in the default locale (en); the client re-applies the persisted
// locale before mounting (startLocale).
const isClient = typeof window !== 'undefined'

export const LOCALES = ['en', 'ar', 'sw']

// English is bundled; the others are downloaded when chosen.
const files = { ar: () => import('./ar.json'), sw: () => import('./sw.json') }
const loads = {}

export const i18n = createI18n({
  legacy: false,
  locale: 'en',
  fallbackLocale: 'en',
  messages: { en },
})

function applyDocumentDir(locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
  // RTL only for Arabic; Swahili and English stay LTR.
  document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr'
}

export function loadLocale(locale) {
  if (!files[locale]) return Promise.resolve()
  // Merge, never set: admin.js may already have added this language's admin texts.
  loads[locale] ||= files[locale]()
    .then((file) => i18n.global.mergeLocaleMessage(locale, file.default))
    .catch((error) => {
      delete loads[locale]
      throw error
    })
  return loads[locale]
}

let choices = 0

export async function setLocale(locale) {
  const next = LOCALES.includes(locale) ? locale : 'en'
  const choice = ++choices
  try {
    await loadLocale(next)
  } catch {
    return false
  }
  if (choice !== choices) return false
  i18n.global.locale.value = next
  applyDocumentDir(next)
  if (isClient) localStorage.setItem('athar-locale', next)
  return true
}

export async function startLocale() {
  try {
    const saved = isClient && localStorage.getItem('athar-locale')
    if (saved && (await setLocale(saved))) return
  } catch { /* storage blocked: carry on with the current language */ }
  applyDocumentDir(i18n.global.locale.value)
}

export function localeLabel(code) {
  if (code === 'ar') return 'العربية'
  if (code === 'sw') return 'Kiswahili'
  return 'English'
}
