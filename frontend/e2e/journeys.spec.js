import { expect, test } from '@playwright/test'
import { PAGES, settled } from './helpers.js'
import { mockApi } from './mocks.js'

async function open(page, path) {
  const entry = PAGES.find((p) => p.path === path)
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
  await open(page, '/quran?tab=read')
  const audio = page.locator('audio').first()
  await page.getByRole('button', { name: 'Play surah' }).click()
  await expect.poll(() => audio.evaluate((el) => !el.paused && el.currentTime > 0)).toBe(true)

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect.poll(() => audio.evaluate((el) => el.paused)).toBe(true)
  await expect(page.getByRole('button', { name: 'Play surah' })).toBeVisible()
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
  await open(page, '/quran?tab=read')
  const behind = page.locator('#athar-app > main')
  await page.getByRole('button', { name: 'Open player' }).last().click()
  await expect(behind).toHaveAttribute('inert')

  await page.getByRole('dialog').getByRole('button', { name: 'Close player' }).click()
  await expect(behind).not.toHaveAttribute('inert')
})

test('the phone bar shows on /learn and covers nothing at the end of the page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await open(page, '/learn')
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
        return box.height > 0 && box.bottom > top && box.top < window.innerHeight
      })
      .map((el) => el.textContent.trim())
  })
  expect(covered).toEqual([])
})
