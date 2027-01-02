import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { CASES, READER, settled, visit } from './helpers.js'

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']

async function check(page, one) {
  const errors = []
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  page.on('pageerror', (error) => errors.push(error.message))
  await visit(page, one)

  const scan = () => new AxeBuilder({ page }).withTags(TAGS).analyze()
  let { violations } = await scan()
  // Text replaced during a scan reads as missing. A real fault is still there the second time.
  if (violations.length) {
    await settled(page, one.entry.ready)
    violations = (await scan()).violations
  }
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

for (const one of CASES) test(one.title, ({ page }) => check(page, one))

// A phone shows the surah list at /quran, so the reader is scanned by itself too.
for (const [name, mode] of [['light', { theme: 'light' }], ['dark', { theme: 'dark' }], ['Arabic', { theme: 'light', locale: 'ar' }]]) {
  test(`${READER.path} ${name}`, ({ page }) => check(page, { entry: READER, ...mode }))
}
