// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import ar from '@/i18n/ar.json'
import { quranApi } from '@/api/quran'
import DownloadsView from './DownloadsView.vue'

const offline = vi.hoisted(() => ({ listDownloads: vi.fn(), getDownload: vi.fn(), removeDownload: vi.fn(), downloadSurah: vi.fn() }))
vi.mock('@/utils/offlineQuran', () => offline)
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: '' }))

const LIST = [
  { surah: 67, reciter: 'Alafasy_128kbps', bytes: 12_000_000, state: 'ready', translations: ['en'], stored: 8, total: 8 },
  { surah: 112, reciter: 'Husary_128kbps', bytes: 500_000, state: 'partial', translations: [], stored: 3, total: 8 },
]

let wrapper

beforeEach(() => {
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
  offline.listDownloads.mockReset().mockResolvedValue(LIST)
  offline.getDownload.mockReset().mockImplementation(async ({ surah }) => LIST.find((d) => d.surah === surah))
  offline.removeDownload.mockReset().mockResolvedValue()
  vi.spyOn(quranApi, 'getInfo').mockResolvedValue({
    chapters: [{ chapter: 67, name: 'Al-Mulk', arabicname: 'الملك' }, { chapter: 112, name: 'Al-Ikhlaas', arabicname: 'الإخلاص' }],
  })
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

async function settle() {
  await flushPromises()
  await vi.dynamicImportSettled()
  await new Promise((resolve) => setTimeout(resolve))
  await flushPromises()
}

async function open(locale = 'en') {
  wrapper = mount(DownloadsView, {
    attachTo: document.body,
    global: {
      plugins: [createI18n({ legacy: false, locale, messages: { en, ar } })],
      stubs: { teleport: true, PageHeader: { props: ['title'], template: '<header><h1>{{ title }}</h1></header>' }, RouterLink: RouterLinkStub },
    },
  })
  await settle()
  return wrapper
}

const rows = () => wrapper.findAll('li')

describe('Downloads', () => {
  it('shows a loader until the list is read', async () => {
    offline.listDownloads.mockReturnValue(new Promise(() => {}))
    await open()
    expect(wrapper.find('[role="status"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain(en.quran.offline.emptyTitle)
  })

  it('lists each surah with its reciter and size, and the space used in all', async () => {
    await open()
    expect(rows().map((row) => row.get('h2').text())).toEqual(['67. Al-Mulk', '112. Al-Ikhlaas'])
    expect(rows()[0].text()).toContain('Mishary Rashid Alafasy')
    expect(rows()[0].text()).toContain('Downloaded · 12 MB')
    expect(rows()[1].text()).toContain('Mahmoud Khalil Al-Husary')
    expect(rows()[1].text()).toContain('Not complete')
    expect(rows()[1].text()).toContain('Continue')
    expect(rows()[0].text()).not.toContain('Continue')
    expect(wrapper.text()).toContain('Total space used: 12.5 MB')
    expect(rows()[0].findComponent(RouterLinkStub).props('to')).toEqual({ path: '/quran', query: { surah: '67', tab: 'read' } })
    expect(wrapper.text()).not.toContain('Word highlight')
  })

  it('opens a surah with the reciter it was downloaded with', async () => {
    await open()
    await rows()[1].findComponent(RouterLinkStub).trigger('click')
    expect(localStorage.setItem).toHaveBeenCalledWith('athar-quran-reciter', 'Husary_128kbps')
  })

  it('uses Arabic names in Arabic', async () => {
    await open('ar')
    expect(rows()[0].get('h2').text()).toContain('الملك')
    expect(rows()[0].text()).toContain('مشاري راشد العفاسي')
  })

  it('still lists them when the surah names cannot be read', async () => {
    quranApi.getInfo.mockRejectedValue(new Error('offline'))
    await open()
    expect(rows()[0].get('h2').text()).toBe('67. Surah 67')
  })

  it('says so when there are none', async () => {
    offline.listDownloads.mockResolvedValue([])
    await open()
    expect(wrapper.text()).toContain(en.quran.offline.emptyTitle)
    expect(wrapper.findComponent(RouterLinkStub).exists()).toBe(true)
    expect(wrapper.find('ul').exists()).toBe(false)
  })

  it('drops a download from the list once it is removed', async () => {
    await open()
    await rows()[0].findAll('button').find((b) => b.text() === 'Remove').trigger('click')
    offline.listDownloads.mockResolvedValue([LIST[1]])
    await wrapper.get('[aria-modal="true"]').findAll('button').find((b) => b.text() === 'Remove').trigger('click')
    await settle()
    expect(offline.removeDownload).toHaveBeenCalledWith({ surah: 67, reciter: 'Alafasy_128kbps' })
    expect(rows().map((row) => row.get('h2').text())).toEqual(['112. Al-Ikhlaas'])
  })
})
