/**
 * Pictures are compared only on Linux, with the fonts CI has.
 * After an intended change of looks, push the branch. The failed run offers new pictures: look at them, then commit them.
 *   gh run download <run id> -n new-screenshots -D frontend/e2e/screenshots.spec.js-snapshots
 */
import { expect, test } from '@playwright/test'
import { CASES, visit } from './helpers.js'

test.skip(process.platform !== 'linux', 'The pictures are made on Linux')
test.skip(({ browserName }) => browserName !== 'chromium', 'Chromium only')

for (const one of CASES) {
  test(`screenshot ${one.title}`, async ({ page }) => {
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
