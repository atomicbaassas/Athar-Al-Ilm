// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithTopicList from './HadithTopicList.vue'

const TOPICS = [
  { id: 11, title: 'Intentions', hadeeths_count: 7 },
  { id: 12, title: 'Prayer', hadeeths_count: 40 },
]

function mountList(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  return mount(HadithTopicList, {
    props: { topics: TOPICS, activeId: null, ...props },
    global: { plugins: [i18n] },
  })
}

describe('HadithTopicList', () => {
  it('gives every topic its own cover, seeded by topic id and stepped by position', () => {
    const wrapper = mountList()
    const thumbs = wrapper.findAll('.h-11.w-11')
    expect(thumbs).toHaveLength(2)
    expect(thumbs[0].classes()).toContain('cover-0')
    expect(thumbs[1].classes()).toContain('cover-1')
  })

  it('shows each title as the source gives it, with its narration count', () => {
    const wrapper = mountList()
    expect(wrapper.text()).toContain('Intentions')
    expect(wrapper.text()).toContain('7 narrations')
  })

  it('marks the active topic and emits the id on choice', async () => {
    const wrapper = mountList({ activeId: 12 })
    const buttons = wrapper.findAll('button')
    expect(buttons[1].attributes('aria-current')).toBe('true')
    expect(buttons[0].attributes('aria-current')).toBeUndefined()
    await buttons[0].trigger('click')
    expect(wrapper.emitted('select')).toEqual([[11]])
  })
})
