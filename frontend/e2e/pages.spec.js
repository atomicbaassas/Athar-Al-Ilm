import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { PAGES, settled } from './helpers.js'
import { mockApi } from './mocks.js'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']

async function check(page, { path, ready, signedIn, admin }, { theme, locale }) {
  const errors = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  await mockApi(page, { signedIn, admin })
  await page.addInitScript(([theme, locale]) => {
    localStorage.setItem('theme', theme)
    if (locale) localStorage.setItem('athar-locale', locale)
  }, [theme, locale])

  await page.goto(path)
  await settled(page, ready)
  if (locale === 'ar') await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze()
  // Only the rule and the elements, so a failure is readable.
  expect.soft(violations.map((v) => ({
    rule: v.id,
    nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')} :: ${n.failureSummary.split('\n')[1]?.trim()}`),
  })), 'axe violations').toEqual([])
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect.soft(sideways, 'sideways scrolling in pixels').toBeLessThanOrEqual(0)
  await expect.soft(page.locator('h1')).toHaveCount(1)
  expect.soft(errors, 'console errors').toEqual([])
}

for (const theme of ['light', 'dark']) {
  for (const entry of PAGES) {
    if (entry.admin && theme === 'dark') continue
    test(`${entry.path} ${theme}`, ({ page }) => check(page, entry, { theme }))
  }
}

// Fixture content is not translated, so each page waits for the same content.
for (const path of ['/', '/quran?tab=learn', '/hadith', '/dashboard']) {
  const entry = PAGES.find((p) => p.path === path)
  test(`${path} Arabic`, ({ page }) => check(page, entry, { theme: 'light', locale: 'ar' }))
}
