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
    // The book counts 7580 hadiths and is numbered to 7583.
    one: async (key, n) => (Number(n) <= 7583 ? { hadithnumber: Number(n), arabic: `نص ${n}`, english: '', grade: '' } : null),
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
  it('opens the number box from "1 of 7,580" and refuses a number the book does not have', async () => {
    const wrapper = await mountPane()
    expect(positionButton(wrapper).text()).toBe('1 of 7,580')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)

    await positionButton(wrapper).trigger('click')
    const box = () => wrapper.get('[role="dialog"]')
    const say = (key, n) => en.hadith[key].replace('{n}', n)
    for (const [bad, message] of [['7584', say('noSuchNarration', '7584')], ['0', say('numberOnly')], ['abc', say('numberOnly')], ['', say('numberOnly')]]) {
      await box().get('input').setValue(bad)
      await box().get('form').trigger('submit')
      await flushPromises()
      expect(box().get('[role="alert"]').text()).toBe(message)
    }
    expect(wrapper.emitted('jump')).toBeUndefined()

    await box().get('input').setValue('7580')
    await box().get('form').trigger('submit')
    expect(wrapper.emitted('jump')).toEqual([['7580']])
    expect(wrapper.find('[role="dialog"]').exists()).toBe(false)
  })

  it('opens a number past the count when the source has it', async () => {
    const wrapper = await mountPane()
    await positionButton(wrapper).trigger('click')
    await wrapper.get('[role="dialog"] input').setValue('7583')
    await wrapper.get('[role="dialog"] form').trigger('submit')
    await flushPromises()
    expect(wrapper.emitted('jump')).toEqual([['7583']])
  })

  it('pages on both sides of a number past the count, and stops after the last one', async () => {
    const button = (wrapper, label) => wrapper.get('nav').findAll('button').find(b => (b.attributes('aria-label') || b.text()) === label)
    const last = await mountPane({ number: '7582' })
    await button(last, en.hadith.prev).trigger('click')
    await button(last, en.hadith.next).trigger('click')
    expect(last.emitted('open')).toEqual([['7581'], ['7583']])

    const past = await mountPane({ number: '7584' })
    expect(button(past, en.hadith.next).attributes('disabled')).toBeDefined()
    expect(button(past, en.hadith.prev).attributes('disabled')).toBeUndefined()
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
