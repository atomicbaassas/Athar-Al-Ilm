// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithBookPane from './HadithBookPane.vue'
import { lastViewed } from './savedHadith.js'

const rows = [1, 2].map(n => ({ hadithnumber: n, arabic: `نص ${n}`, english: `Text ${n}`, grade: 'Sahih' }))
vi.mock('@/api/ummahHadith', () => ({
  ummahHadithApi: {
    list: async () => ({ hadiths: rows, total_pages: 400 }),
    one: async () => null,
  },
}))

async function mountPane(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const wrapper = mount(HadithBookPane, {
    props: { book: { key: 'bukhari', name: 'Sahih al-Bukhari', total_hadiths: 7580 }, ...props },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
  await flushPromises()
  return wrapper
}

const positionButton = wrapper => wrapper.get('[data-testid="hadith-position"]')

describe('HadithBookPane', () => {
  it('opens the number box from "1 of 7,580" and refuses a number past the end', async () => {
    const wrapper = await mountPane()
    expect(positionButton(wrapper).text()).toBe('1 of 7,580')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await positionButton(wrapper).trigger('click')
    const box = () => wrapper.get('[role="dialog"]')
    for (const bad of ['7581', '0', 'abc', '']) {
      await box().get('input').setValue(bad)
      await box().get('form').trigger('submit')
      expect(box().get('[role="alert"]').text()).toBe('Enter a number from 1 to 7,580.')
    }
    expect(wrapper.emitted('jump')).toBeUndefined()

    await box().get('input').setValue('7580')
    await box().get('form').trigger('submit')
    expect(wrapper.emitted('jump')).toEqual([['7580']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('pages with the next button, keeping the source Arabic', async () => {
    const wrapper = await mountPane({ number: '1' })
    expect(wrapper.get('[lang="ar"]').element.textContent).toBe('نص 1')
    await wrapper.get(`button[aria-label="${en.hadith.next}"]`).trigger('click')
    expect(wrapper.emitted('open')).toEqual([['2']])
  })

  it('remembers the narration on screen for Continue reading', async () => {
    await mountPane({ number: '2' })
    expect(lastViewed.value).toEqual({ id: 'book:bukhari:2', title: 'Sahih al-Bukhari, no. 2', arabic: 'نص 2' })
  })
})
