// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithTopicPane from './HadithTopicPane.vue'

vi.mock('@/api/hadeeth', () => ({
  hadeethApi: {
    one: async id => ({ id, title: `Title ${id}`, hadeeth_ar: `نص ${id}`, hadeeth: `Text ${id}`, explanation: `Why ${id}`, grade: 'Authentic', attribution: 'Agreed upon' }),
  },
}))
vi.mock('./topicBooks.json', () => ({ default: { books: ['bukhari'], masks: {} } }))

const titles = { titlesFor: async () => ['9', '10'].map(id => ({ id, title: `Title ${id}`, key: `title ${id}` })) }

async function mountPane(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const wrapper = mount(HadithTopicPane, {
    props: { language: 'en', languageName: 'English', categoryId: '1', title: 'Creed', titles, ...props },
    global: { plugins: [i18n], stubs: { teleport: true } },
  })
  await flushPromises()
  return wrapper
}

const checked = wrapper => wrapper.get('fieldset input:checked').attributes('value')

describe('HadithTopicPane', () => {
  it('returns to the hadith when moving to the next one', async () => {
    const wrapper = await mountPane({ narrationId: '9' })
    await wrapper.get('input[value="explanation"]').trigger('change')
    expect(checked(wrapper)).toBe('explanation')

    await wrapper.setProps({ narrationId: '10' })
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Title 10')
    expect(checked(wrapper)).toBe('hadith')
  })

  it('filters the narrations of the topic from the position', async () => {
    const wrapper = await mountPane({ narrationId: '9' })
    const position = () => wrapper.get('[data-testid="hadith-position"]')
    expect(position().text()).toBe('HadeethEnc no. 9')

    await position().trigger('click')
    await wrapper.get('[role="dialog"] input[type="search"]').setValue('title 10')
    await flushPromises()
    expect(position().text()).toBe('1 of 1')
    expect(wrapper.get('h1').text()).toBe('Title 10')

    await wrapper.get('[role="dialog"] input[type="search"]').setValue('nothing like it')
    expect(wrapper.find('h1').exists()).toBe(true)
    await wrapper.findAll('button').find(b => b.text() === en.hadith.showAll).trigger('click')
    await flushPromises()
    expect(wrapper.get('h1').text()).toBe('Title 9')
  })
})
