// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import ar from '@/i18n/ar.json'
import { useAuthStore } from '@/stores/auth'
import { memoriseApi } from '@/api/memorise'
import { quranApi } from '@/api/quran'
import MemoriseOffer from './MemoriseOffer.vue'
import MemoriseView from './MemoriseView.vue'
import { daysLeft } from './MemoriseRecord'

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: {} }),
  useRouter: () => ({ push: vi.fn() }),
  RouterLink: { props: ['to'], template: '<a><slot /></a>' },
}))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: '' }))

const summary = { surah: 78, total: 3, memorised: 0, review: 0, next_ayah: 1 }

async function open(token) {
  localStorage.clear()
  if (token) localStorage.setItem('access_token', token)
  setActivePinia(createPinia())
  useAuthStore()
  const wrapper = mount(MemoriseView, {
    global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })] },
  })
  await flushPromises()
  return wrapper
}

const label = (wrapper) => wrapper.find('[data-ayah="1"]').attributes('aria-label')

beforeEach(() => {
  const data = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    clear: () => data.clear(),
  })
  vi.restoreAllMocks()
  vi.spyOn(memoriseApi, 'overview').mockResolvedValue({ daily_goal: 2, surahs: [summary] })
  vi.spyOn(memoriseApi, 'surah').mockResolvedValue({ ...summary, marks: {} })
  vi.spyOn(quranApi, 'getInfo').mockResolvedValue({ chapters: [{ chapter: 78, name: 'An-Naba' }] })
})

describe('MemoriseView', () => {
  it('moves new, memorised, review, new and sends the taps one at a time in order', async () => {
    const sent = []
    const answers = []
    vi.spyOn(memoriseApi, 'mark').mockImplementation((n, marks) => {
      sent.push(marks[0].state)
      return new Promise((resolve) => answers.push(() => resolve({ ...summary, marks: { 1: marks[0].state } })))
    })
    const wrapper = await open('t')
    expect(label(wrapper)).toBe('Ayah 1, not yet memorised')
    for (const state of ['memorised', 'review today', 'not yet memorised']) {
      await wrapper.find('[data-ayah="1"]').trigger('click')
      expect(label(wrapper)).toBe(`Ayah 1, ${state}`)
    }
    expect(sent).toEqual(['memorised'])
    answers[0]()
    await flushPromises()
    // An older answer does not undo a newer tap.
    expect(label(wrapper)).toBe('Ayah 1, not yet memorised')
    answers[1]()
    await flushPromises()
    answers[2]()
    await flushPromises()
    expect(sent).toEqual(['memorised', 'review', 'new'])
  })

  it('puts the old state back and says so when saving fails', async () => {
    vi.spyOn(memoriseApi, 'mark').mockRejectedValue(new Error('offline'))
    const wrapper = await open('t')
    await wrapper.find('[data-ayah="1"]').trigger('click')
    await flushPromises()
    expect(label(wrapper)).toBe('Ayah 1, not yet memorised')
    expect(wrapper.find('[role="alert"]').text()).toContain('Ayah 1 was not saved')
  })

  it('counts the days left', () => {
    expect([1, 2, 3, 5].map((goal) => daysLeft(286, 0, goal))).toEqual([286, 143, 96, 58])
    expect(daysLeft(286, 285, 5)).toBe(1)
    expect(daysLeft(286, 286, 2)).toBe(0)
  })

  it('sends nothing when signed out', async () => {
    const wrapper = await open(null)
    expect(wrapper.text()).toContain(en.memorise.signedOut)
    expect(memoriseApi.overview).not.toHaveBeenCalled()
    expect(quranApi.getInfo).not.toHaveBeenCalled()
  })
})

describe('MemoriseOffer', () => {
  it('marks only when the learner asks', async () => {
    vi.spyOn(memoriseApi, 'addSurah').mockResolvedValue({})
    const mark = vi.spyOn(memoriseApi, 'mark').mockResolvedValue({})
    const wrapper = mount(MemoriseOffer, {
      props: { surah: 78, ayah: 2 },
      global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })] },
    })
    await flushPromises()
    expect(mark).not.toHaveBeenCalled()
    await wrapper.find('button').trigger('click')
    await flushPromises()
    expect(mark).toHaveBeenCalledWith(78, [expect.objectContaining({ ayah: 2, state: 'memorised' })])
    expect(wrapper.text()).toContain('Marked as memorised.')
  })
})

describe('MemoriseView in Arabic', () => {
  it('names the surah in Arabic and never in English', async () => {
    localStorage.clear()
    localStorage.setItem('access_token', 't')
    setActivePinia(createPinia())
    useAuthStore()
    vi.spyOn(quranApi, 'getInfo').mockResolvedValue({ chapters: [{ chapter: 78, name: 'An-Naba', englishname: 'The Great News', arabicname: 'النبأ' }] })
    const wrapper = mount(MemoriseView, {
      global: { plugins: [createI18n({ legacy: false, locale: 'ar', messages: { en, ar } })] },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('النبأ')
    expect(wrapper.text()).not.toMatch(/An-Naba|The Great News/)
  })
})
