/**
 * A learner downloads a short surah, loses the connection, and listens. Runs only with
 * playwright.offline.config.js: a build with downloads switched on and a stand-in server.
 * The Arabic is the site's own file; the translation and the recitation are stand-ins; everyayah.com is never asked.
 */
import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'

// Linux WebKit, used in CI, is not Safari and its media loading is unproven here.
test.skip(({ browserName }) => browserName === 'webkit' && process.platform !== 'darwin', 'WebKit is checked on a Mac')

const SURAH = '/quran?surah=112&tab=read'
const AYAT = [1, 2, 3, 4].map((verse) => `https://everyayah.com/data/Alafasy_128kbps/11200${verse}.mp3`)

const ARABIC = JSON.parse(readFileSync(new URL('../public/quran-text/v1/112.json', import.meta.url))).chapter[3].text

const asked = []

test.beforeEach(async ({ context }) => {
  asked.length = 0
  // The page's own requests; the worker's are answered by everyayahStandIn.js.
  await context.route(/everyayah\.com/, (route) => {
    asked.push(route.request().url())
    return route.abort()
  })
  await context.addInitScript(() => {
    window.heard = []
    document.addEventListener('ended', (event) => window.heard.push(event.target.currentSrc), true)
  })
})

test.afterEach(() => expect(asked).toEqual([]))

const settings = async (page) => {
  await page.getByRole('button', { name: 'Reader settings' }).filter({ visible: true }).first().click()
  return page.getByRole('dialog', { name: 'Reader settings' })
}

/** Everything in Cache Storage, as `cache name: path`. */
const stored = (page) => page.evaluate(async () => {
  const found = []
  for (const name of await caches.keys()) {
    for (const request of await (await caches.open(name)).keys()) found.push(`${name}: ${new URL(request.url).pathname}`)
  }
  return found
})
const ofTheSurah = (entries) => entries.filter((entry) => /\/112(\d{3}\.mp3|\.json)?$|quranapi/.test(entry))

async function download(page) {
  await page.goto(SURAH)
  await expect(page.locator('#ayah-4')).toBeVisible()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (!navigator.serviceWorker.controller) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
    }
  })
  // Read again through the worker, as on any later visit: it copies the text into its own cache.
  await page.reload()
  await expect(page.locator('#ayah-4')).toBeVisible()

  const panel = await settings(page)
  await panel.getByRole('button', { name: 'Download for offline' }).click()
  await expect(panel.getByText(/^About [\d.]+ MB$/)).toBeVisible()
  await panel.getByRole('button', { name: 'Download', exact: true }).click()
  await expect(panel.getByText(/^Downloaded · [\d.]+ MB$/)).toBeVisible({ timeout: 30000 })
  return panel
}

test('a downloaded surah opens and plays from the first ayah to the last with no connection', async ({ page, context, baseURL }) => {
  await download(page)
  await context.addCookies([{ name: 'offline', value: '1', url: baseURL }])
  // Only what the download stored is left: nothing the visits before it happened to keep.
  await page.evaluate(async () => {
    for (const name of await caches.keys()) if (name !== 'athar-offline-v1') await caches.delete(name)
  })
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto(SURAH)
  await expect(reopened.locator('#ayah-4')).toContainText(ARABIC)
  await expect(reopened.locator('#ayah-4')).toContainText('[Placeholder translation 4]')
  await expect(reopened.getByRole('alert')).toHaveCount(0)
  await reopened.getByRole('button', { name: 'Play surah' }).filter({ visible: true }).first().click()
  await expect.poll(() => reopened.evaluate(() => window.heard), { timeout: 20000 }).toEqual(AYAT)
  await expect(reopened.locator('main audio')).not.toHaveAttribute('src')
  await expect(reopened.getByRole('alert')).toHaveCount(0)

  // The installed app starts at the dashboard, which needs an account and a connection.
  await reopened.goto('/dashboard')
  await expect(reopened.getByRole('heading', { name: 'You are offline' })).toBeVisible()
  await reopened.getByRole('link', { name: 'Open your downloads' }).click()
  const row = reopened.getByRole('listitem').filter({ hasText: '112. Al-Ikhlaas' })
  await expect(row).toContainText('Mishary Rashid Alafasy')
  await expect(reopened.getByText(/^Total space used: [\d.]+ MB$/)).toBeVisible()

  await row.getByRole('button', { name: 'Remove' }).click()
  await reopened.getByRole('dialog', { name: 'Remove this download?' }).getByRole('button', { name: 'Remove' }).click()
  await expect(reopened.getByRole('heading', { name: 'No downloads yet' })).toBeVisible()
  const left = await stored(reopened)
  expect(left.filter((entry) => entry.startsWith('athar-offline-v1'))).toEqual([])
  expect(ofTheSurah(left)).toEqual([])
})

test('removing a download frees its space in every cache', async ({ page }) => {
  const panel = await download(page)
  // The worker's own cache holds copies of the text too.
  const copies = async () => ofTheSurah(await stored(page)).filter((entry) => !entry.startsWith('athar-offline-v1'))
  await expect.poll(copies).not.toEqual([])

  await panel.getByRole('button', { name: 'Remove' }).click()
  await page.getByRole('dialog', { name: 'Remove this download?' }).getByRole('button', { name: 'Remove' }).click()
  await expect(panel.getByRole('button', { name: 'Download for offline' })).toBeVisible()

  const left = await stored(page)
  expect(left.filter((entry) => entry.startsWith('athar-offline-v1'))).toEqual([])
  expect(ofTheSurah(left)).toEqual([])
})

// Arabic and Swahili load their words before the app starts, and the page can finish loading first.
for (const locale of ['ar', 'sw']) {
  test(`the worker is there for a reader in ${locale} whose words arrive late`, async ({ page }) => {
    await page.addInitScript((lang) => localStorage.setItem('athar-locale', lang), locale)
    await page.route(new RegExp(`/assets/${locale}-[\\w-]+\\.js$`), async (route) => {
      await new Promise((done) => setTimeout(done, 1500))
      await route.continue()
    })
    await page.goto(SURAH)
    await expect(page.locator('#ayah-4')).toBeVisible()
    await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(1)
  })
}
