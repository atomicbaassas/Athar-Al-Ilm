/**
 * Pictures are compared only on Linux, with the fonts CI has.
 * After an intended change of looks, run `npm run e2e:update` (needs Docker) and commit the new pictures.
 */
import { existsSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { CASES, visit } from './helpers.js'

const NO_PICTURES = !existsSync(new URL('./screenshots.spec.js-snapshots', import.meta.url))

test.skip(process.platform !== 'linux', 'The pictures are made on Linux')
test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only')

for (const one of CASES) {
  test(`screenshot ${one.title}`, async ({ page }, testInfo) => {
    // shortcut: skipped until the first pictures are committed; delete this line then.
    test.skip(NO_PICTURES && testInfo.config.updateSnapshots === 'missing', 'No pictures yet: npm run e2e:update')
    // Prayer times, greetings and the week strip all read the clock.
    await page.clock.setFixedTime(new Date('2027-01-01T09:00:00+03:00'))
    await visit(page, one)
    const name = one.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '') || 'home'
    await expect(page).toHaveScreenshot(`${name}.png`, {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: 0.002,
    })
  })
}
