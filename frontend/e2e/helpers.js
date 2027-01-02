import { expect } from '@playwright/test'
import { mockApi } from './mocks.js'

/** Each page, with the content that shows it has finished loading. */
export const PAGES = [
  { path: '/', ready: (p) => p.getByText('Test Track').first() },
  { path: '/learn', ready: (p) => p.getByText('Test Track').first() },
  // A phone shows the surah list here, a computer the reader.
  { path: '/quran?tab=read', ready: (p) => p.locator('#ayah-1:visible, [data-surah="1"]:visible').first() },
  { path: '/hadith', ready: (p) => p.getByText('[Placeholder hadith text for tests]').or(p.getByText('Sahih Muslim')).first() },
  { path: '/library', ready: (p) => p.getByRole('heading', { name: 'Test book' }) },
  { path: '/login', ready: (p) => p.locator('input[type="password"]') },
  { path: '/dashboard', signedIn: true, ready: (p) => p.getByText('Test subject').first() },
  { path: '/quran/memorise', signedIn: true, ready: (p) => p.locator('[data-ayah="1"]') },
  { path: '/admin', admin: true, ready: (p) => p.getByText('e2e-track') },
  { path: '/lesson/e2e-lesson', ready: (p) => p.getByText('Test lesson text.').first() },
]

export async function settled(page, ready) {
  await expect(ready(page)).toBeVisible()
  await expect(page.locator('html[data-waiting]')).toHaveCount(0)
  await expect(page.locator('[role="status"] img')).toHaveCount(0)
  await page.evaluate(() => document.fonts.ready)
  // Names and numbers still arriving: axe reads text that is replaced while it runs as missing.
  await page.evaluate(() => new Promise((done) => {
    let timer = setTimeout(done, 300)
    new MutationObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(done, 300)
    }).observe(document.body, { childList: true, characterData: true, subtree: true })
  }))
}

/** A surah open in the reader, at every width. */
export const READER = { path: '/quran?surah=1&tab=read', ready: (p) => p.locator('#ayah-1') }

const byPath = (path) => PAGES.find((p) => p.path === path)

/** Every page in both modes (admin is light only), then four in Arabic. */
export const CASES = [
  ...['light', 'dark'].flatMap((theme) => PAGES
    .filter((entry) => !(entry.admin && theme === 'dark'))
    .map((entry) => ({ entry, theme }))),
  // Fixture content is not translated, so each page waits for the same content.
  ...['/', '/quran?tab=read', '/hadith', '/dashboard'].map((path) => ({ entry: byPath(path), theme: 'light', locale: 'ar' })),
].map((one) => ({ ...one, title: `${one.entry.path} ${one.locale ? 'Arabic' : one.theme}` }))

export async function visit(page, { entry, theme, locale }) {
  await mockApi(page, entry)
  await page.addInitScript(([theme, locale]) => {
    localStorage.setItem('theme', theme)
    if (locale) localStorage.setItem('athar-locale', locale)
  }, [theme, locale])
  await page.goto(entry.path)
  await settled(page, entry.ready)
  if (locale === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
}
