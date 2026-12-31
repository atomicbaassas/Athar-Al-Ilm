// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithBookRow from './HadithBookRow.vue'

const BOOK = { key: 'bukhari', name: 'Sahih al-Bukhari', arabic_name: 'صحيح البخاري', total_hadiths: 7580 }

function mountRow(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  return mount(HadithBookRow, {
    props: { book: BOOK, ...props },
    global: { plugins: [i18n] },
  })
}

describe('HadithBookRow', () => {
  it('shows the name and count beside the book colour', () => {
    const wrapper = mountRow()
    expect(wrapper.text()).toContain('Sahih al-Bukhari')
    expect(wrapper.text()).toContain('7,580 narrations')
    expect(wrapper.get('[aria-hidden="true"]').attributes('style')).toContain('background')
    expect(wrapper.get('button').attributes('type')).toBe('button')
  })

  it('marks the selected book for assistive tech and visually', () => {
    const wrapper = mountRow({ selected: true })
    expect(wrapper.get('button').attributes('aria-current')).toBe('true')
    expect(wrapper.get('button').classes()).toContain('bg-panel')
  })

  it('emits the key when the row is chosen', async () => {
    const wrapper = mountRow()
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['bukhari']])
  })
})
