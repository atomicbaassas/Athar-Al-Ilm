// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import ar from '@/i18n/ar.json'
import DownloadControls from './DownloadControls.vue'

const offline = vi.hoisted(() => ({
  appSize: vi.fn(), downloadSurah: vi.fn(), estimateSize: vi.fn(), getDownload: vi.fn(),
  isOfflineSupported: vi.fn(), removeDownload: vi.fn(),
}))
vi.mock('@/utils/offlineQuran', () => offline)

const failure = (code) => Object.assign(new Error(code), { code })
const record = (extra) => ({ state: 'ready', bytes: 12_000_000, translations: ['en'], stored: 8, total: 8, ...extra })

/** A download that moves when the test says, and stops when its signal does. */
function running() {
  const job = {}
  offline.downloadSurah.mockImplementation(({ signal, onProgress }) => {
    job.progress = onProgress
    job.signal = signal
    return new Promise((resolve, reject) => {
      job.done = resolve
      job.fail = reject
      signal.addEventListener('abort', () => reject(failure('cancelled')))
    })
  })
  return job
}

let wrapper

beforeEach(() => {
  offline.getDownload.mockReset().mockResolvedValue(null)
  offline.estimateSize.mockReset().mockResolvedValue(11_000_000)
  offline.appSize.mockReset().mockResolvedValue(1_000_000)
  offline.isOfflineSupported.mockReset().mockResolvedValue(true)
  offline.removeDownload.mockReset().mockResolvedValue()
  offline.downloadSurah.mockReset()
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
})

async function settle() {
  await flushPromises()
  await vi.dynamicImportSettled()
  await new Promise((resolve) => setTimeout(resolve))
  await flushPromises()
}

async function open(props = {}, { locale = 'en' } = {}) {
  wrapper = mount(DownloadControls, {
    attachTo: document.body,
    props: { surah: 67, reciter: 'Alafasy_128kbps', translation: 'en', name: 'Al-Mulk', ...props },
    global: { plugins: [createI18n({ legacy: false, locale, messages: { en, ar } })], stubs: { teleport: true } },
  })
  await settle()
  return wrapper
}

const button = (name) => wrapper.findAll('button').find((b) => b.text() === name)
const press = async (name) => {
  expect(button(name), name).toBeDefined()
  button(name).element.focus()
  await button(name).trigger('click')
  await settle()
}
const dialog = () => new DOMWrapper(document.body).find('[aria-modal="true"]')

describe('before a download', () => {
  it('asks nothing of the recitation host until the button is pressed', async () => {
    await open()
    expect(button('Download for offline')).toBeDefined()
    expect(offline.estimateSize).not.toHaveBeenCalled()
  })

  it('shows the size first, with what is left out', async () => {
    await open()
    await press('Download for offline')
    expect(wrapper.text()).toContain('About 12 MB')
    expect(wrapper.text()).toContain('Mushaf pages and Tafsir are not included.')
    expect(wrapper.text()).not.toContain('mobile data')
    expect(offline.estimateSize).toHaveBeenCalledWith({ surah: 67, reciter: 'Alafasy_128kbps' })
    expect(offline.downloadSurah).not.toHaveBeenCalled()
    expect(document.activeElement.textContent.trim()).toBe('Download')
    await press('Not now')
    expect(button('Download for offline')).toBeDefined()
  })

  it.each([[{ type: 'cellular' }], [{ saveData: true }]])('warns on mobile data: %o', async (connection) => {
    vi.stubGlobal('navigator', { connection })
    await open()
    await press('Download for offline')
    expect(wrapper.text()).toContain('You are on mobile data.')
  })

  it.each([
    ['offline', 'This needs a connection.'],
    ['source', 'The recitation source did not answer.'],
  ])('says why the size cannot be read: %s', async (code, message) => {
    offline.estimateSize.mockRejectedValue(failure(code))
    await open()
    await press('Download for offline')
    expect(wrapper.get('[role="alert"]').text()).toContain(message)
    expect(button('Download for offline')).toBeDefined()
  })

  it('says so when the browser cannot keep downloads', async () => {
    offline.isOfflineSupported.mockResolvedValue(false)
    await open()
    await press('Download for offline')
    expect(wrapper.get('[role="alert"]').text()).toContain('cannot keep downloads')
    expect(offline.estimateSize).not.toHaveBeenCalled()
  })
})

describe('while it downloads', () => {
  async function start() {
    const job = running()
    await open()
    await press('Download for offline')
    await press('Download')
    return job
  }

  it('shows how far it is, and ends as downloaded', async () => {
    const job = await start()
    expect(offline.downloadSurah).toHaveBeenCalledWith(expect.objectContaining({ surah: 67, reciter: 'Alafasy_128kbps', translation: 'en' }))
    job.progress({ fraction: 0.4 })
    await settle()
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuenow')).toBe('40')
    expect(wrapper.text()).toContain('Downloading 40%')
    offline.getDownload.mockResolvedValue(record())
    job.done()
    await settle()
    expect(wrapper.text()).toContain('Downloaded · 12 MB')
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('can be cancelled, and then continued', async () => {
    const job = await start()
    offline.getDownload.mockResolvedValue(record({ state: 'partial', stored: 3 }))
    await press('Cancel')
    expect(job.signal.aborted).toBe(true)
    expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Not complete')
    await press('Continue')
    expect(offline.downloadSurah).toHaveBeenCalledTimes(2)
  })

  it('says that a full device kept what was saved', async () => {
    const job = await start()
    offline.getDownload.mockResolvedValue(record({ state: 'partial' }))
    job.fail(failure('full'))
    await settle()
    expect(wrapper.get('[role="alert"]').text()).toContain('out of space. What was saved is kept.')
    expect(button('Continue')).toBeDefined()
  })

  it('goes on when another surah is chosen, and does not show on it', async () => {
    const job = await start()
    await wrapper.setProps({ surah: 2, name: 'Al-Baqarah' })
    await settle()
    job.progress({ fraction: 0.9 })
    await settle()
    expect(job.signal.aborted).toBe(false)
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false)
    expect(button('Download for offline')).toBeDefined()
  })

  it('is joined again when the row opens during one', async () => {
    running()
    offline.getDownload.mockResolvedValue(record({ state: 'downloading' }))
    await open()
    expect(offline.downloadSurah).toHaveBeenCalledWith(expect.objectContaining({ surah: 67, translation: 'none' }))
    expect(button('Cancel')).toBeDefined()
  })
})

describe('once downloaded', () => {
  beforeEach(() => offline.getDownload.mockResolvedValue(record()))

  it('says that word highlight is off, for a reciter who has it', async () => {
    await open()
    expect(wrapper.text()).toContain('Word highlight is off for a downloaded surah.')
    await wrapper.setProps({ reciter: 'Ghamadi_40kbps' })
    await settle()
    expect(wrapper.text()).not.toContain('Word highlight')
  })

  it('offers the chosen translation when it was not stored', async () => {
    running()
    await open({ translation: 'sw' })
    expect(wrapper.text()).toContain('The chosen translation is not downloaded yet.')
    await press('Download')
    expect(offline.downloadSurah).toHaveBeenCalledWith(expect.objectContaining({ translation: 'sw' }))
  })

  it('removes only after the question is answered', async () => {
    await open()
    await press('Remove')
    expect(dialog().text()).toContain('Al-Mulk')
    expect(dialog().text()).toContain('Mishary Rashid Alafasy')
    await dialog().findAll('button').find((b) => b.text() === 'Keep').trigger('click')
    await settle()
    expect(offline.removeDownload).not.toHaveBeenCalled()

    await press('Remove')
    offline.getDownload.mockResolvedValue(null)
    await dialog().findAll('button').find((b) => b.text() === 'Remove').trigger('click')
    await settle()
    expect(offline.removeDownload).toHaveBeenCalledWith({ surah: 67, reciter: 'Alafasy_128kbps' })
    expect(dialog().exists()).toBe(false)
    expect(button('Download for offline')).toBeDefined()
    expect(document.activeElement.textContent.trim()).toBe('Download for offline')
    expect(wrapper.emitted('change')).toBeTruthy()
  })
})
