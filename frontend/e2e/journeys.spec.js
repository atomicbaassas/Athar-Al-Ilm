import { expect, test } from '@playwright/test'
import { PAGES, READER, settled } from './helpers.js'
import { mockApi } from './mocks.js'

async function open(page, path) {
  const entry = [READER, ...PAGES].find((p) => p.path === path)
  await mockApi(page, entry)
  await page.goto(path)
  await settled(page, entry.ready)
}

test('the chosen language stays after a reload', async ({ page }) => {
  await open(page, '/library')
  const menu = page.getByRole('button', { name: /^(Menu|القائمة)$/ })
  if (await menu.isVisible()) await menu.click()
  await page.getByRole('combobox', { name: 'Language', exact: true }).selectOption('ar')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
})

test('an ayah plays and pauses', async ({ page }) => {
  await open(page, READER.path)
  const audio = page.locator('audio').first()
  await page.getByRole('button', { name: 'Play surah' }).click()
  await expect.poll(() => audio.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true)

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect.poll(() => audio.evaluate((el) => el.paused)).toBe(true)
  await expect(page.getByRole('button', { name: 'Play surah' })).toBeVisible()
})

test('the recitation goes on through Back, the player, settings and a change of width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await open(page, '/quran?tab=read')
  await page.locator('[data-surah="1"]').click()
  await page.getByRole('button', { name: 'Play surah' }).click()
  const audio = page.locator('#athar-app > main audio')
  await expect.poll(() => audio.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true)
  await audio.evaluate((el) => el.addEventListener('pause', () => { el.dataset.stopped = 'yes' }))

  await page.getByRole('button', { name: 'Open player' }).last().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Hide player' }).click()
  await page.getByRole('button', { name: 'Show player' }).click()
  await page.getByRole('button', { name: 'Open player' }).last().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close player' }).click()
  await page.locator('[data-settings]:visible').click()
  await page.getByRole('dialog').getByRole('radio', { name: 'Kiswahili' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click()

  await page.goBack()
  await expect(page.locator('[data-quran-home]')).toBeVisible()
  await expect(page.locator('#ayah-1')).toBeHidden()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('#ayah-1')).toBeVisible()
  await page.setViewportSize({ width: 360, height: 780 })
  await page.locator('[data-surah="1"]').click()
  await expect(page.locator('#ayah-1')).toBeVisible()

  await expect(audio).toHaveCount(1)
  expect(await audio.evaluate((el) => ({ paused: el.paused, stopped: el.dataset.stopped }))).toEqual({ paused: false, stopped: undefined })
})

test('Escape closes a pop-up and focus returns to its opener', async ({ page }) => {
  await open(page, '/quran/memorise')
  // The keyboard, because Safari does not focus a button that is clicked.
  const opener = page.getByRole('button', { name: 'Add a surah' }).first()
  await opener.focus()
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Add a surah' })
  await expect(dialog).toBeFocused()

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('an ayah is marked memorised', async ({ page }) => {
  await open(page, '/quran/memorise')
  const ayah = page.locator('[data-ayah="1"]')
  const before = await ayah.getAttribute('aria-label')
  // The mark shows before it is saved, so wait for the save before the reload.
  const saved = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().endsWith('/memorise/1/'))
  await ayah.click()
  await saved
  await expect(ayah).toHaveClass(/ayah--memorised/)
  await expect(ayah).not.toHaveAttribute('aria-label', before)

  await page.reload()
  await expect(ayah).toHaveClass(/ayah--memorised/)
})

test('the page behind the full-screen player is out of reach until it closes', async ({ page }) => {
  await open(page, READER.path)
  const behind = page.locator('#athar-app > main')
  await page.getByRole('button', { name: 'Open player' }).last().click()
  await expect(behind).toHaveAttribute('inert')

  await page.getByRole('dialog').getByRole('button', { name: 'Close player' }).click()
  await expect(behind).not.toHaveAttribute('inert')
})

test('a visitor on a phone goes from the menu to a section', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await open(page, '/')
  await expect(page.locator('.phone-bar')).toHaveCount(0)
  await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('dialog', { name: 'Menu' }).getByRole('link', { name: 'Learn' }).click()
  await expect(page).toHaveURL(/\/learn$/)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

for (const path of ['/', '/learn', '/library', '/hadith']) {
  test(`the hero of ${path} starts at the top, its words below the header`, async ({ page }) => {
    await open(page, path)
    const top = (selector) => page.locator(selector).first().evaluate((el) => Math.round(el.getBoundingClientRect().top))
    expect(await top('.under-bar')).toBe(0)
    // Hadith has no site header on a phone.
    const header = await page.locator('.site-header').evaluate((el) => el.getBoundingClientRect().bottom)
    if (header) expect(Math.abs(header - 82)).toBeLessThan(2)
    expect(await top('.under-bar h1')).toBeGreaterThan(header)
  })
}

test('a phone lists the Quran by juz from the filter sheet, and the row fits beside the search', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page, '/quran?tab=read')
  const filters = page.getByRole('button', { name: 'Filters' })
  const search = page.getByRole('searchbox').first()
  expect((await filters.boundingBox()).y).toBeCloseTo((await search.locator('..').boundingBox()).y, 0)
  await filters.click()
  await page.getByRole('dialog', { name: 'Filters' }).getByRole('button', { name: 'Juz' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Go to Juz' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Filters, 1 on' })).toBeVisible()
})

test('on a phone the surah name opens a searchable sheet, and back leads to the list', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page, READER.path)
  await page.getByRole('button', { name: /^Choose a surah/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Surahs' })
  await sheet.getByRole('searchbox').fill('kahf')
  await expect(sheet.locator('[data-surah]')).toHaveCount(1)
  // The filter opens over this sheet, and Escape closes only the filter.
  await sheet.getByRole('button', { name: 'Filters' }).click()
  const filters = page.getByRole('dialog', { name: 'Filters' })
  await expect(filters.getByRole('button', { name: 'Juz' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(filters).toHaveCount(0)
  await sheet.getByRole('button', { name: 'Close' }).click()
  await expect(sheet).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to the surah list' }).click()
  await expect(page.locator('#quran-list [data-surah="1"]')).toBeVisible()
})

test('the hadith book name opens a searchable sheet, and back returns to the shelf it came from', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await open(page, '/hadith')
  await page.getByRole('button', { name: /^Sahih al-Bukhari/ }).click()
  await page.getByRole('button', { name: /^Choose a book or topic/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Books' })
  await expect(sheet.locator('[aria-current="true"]')).toContainText('Bukhari')
  await sheet.getByRole('searchbox').fill('bukhari 1')
  await sheet.getByRole('button', { name: /Bukhari.*1$/ }).click()
  await expect(sheet).toHaveCount(0)
  await expect(page).toHaveURL(/book=bukhari.*n=1/)
  await page.getByRole('button', { name: 'Back to the list' }).click()
  await expect(page).not.toHaveURL(/book=/)
  // It went back instead of adding a screen: Forward still leads to the book.
  await page.goForward()
  await expect(page).toHaveURL(/book=bukhari/)
})

test('the phone bar shows on /learn for a learner and covers nothing at the end of the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const entry = PAGES.find((p) => p.path === '/learn')
  await mockApi(page, { signedIn: true })
  await page.goto('/learn')
  await settled(page, entry.ready)
  const bar = page.getByRole('navigation', { name: 'Main navigation' })
  await expect(bar.getByRole('link', { name: 'Learn' })).toHaveAttribute('aria-current', 'page')

  // The test page is short, so make it long and put a button at its very end.
  await page.locator('#athar-app > main').evaluate((main) => {
    const space = document.createElement('div')
    space.style.height = '1000px'
    const last = document.createElement('button')
    last.textContent = 'Last on the page'
    main.append(space, last)
  })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await expect(page.getByRole('button', { name: 'Last on the page' })).toBeInViewport({ ratio: 1 })

  const covered = await bar.evaluate((nav) => {
    const top = nav.getBoundingClientRect().top
    return [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"]')]
      .filter((el) => !nav.contains(el))
      .filter((el) => {
        const box = el.getBoundingClientRect()
        return box.height > 0 && box.bottom > top + 1 && box.top < window.innerHeight
      })
      .map((el) => el.textContent.trim())
  })
  expect(covered).toEqual([])
})

// As built: utils/offlineSwitch.js is off until everyayah.com has given permission.
test('offline downloads are switched off: no button, no page', async ({ page }) => {
  await open(page, READER.path)
  await page.getByRole('button', { name: 'Reader settings' }).filter({ visible: true }).first().click()
  const panel = page.getByRole('dialog', { name: 'Reader settings' })
  await expect(panel.getByRole('button', { name: 'Larger Arabic' })).toBeVisible()
  await expect(panel.getByText(/download/i)).toHaveCount(0)

  await page.goto('/quran/downloads')
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
})
