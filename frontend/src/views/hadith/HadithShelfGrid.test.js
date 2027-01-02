// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithShelfGrid from './HadithShelfGrid.vue'

const ORDER = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'ibnmajah', 'nasai', 'malik', 'nawawi', 'qudsi']
const books = ORDER.map(key => ({ key, name: `Book ${key}`, arabic_name: `كتاب ${key}` }))

function mountShelf(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  return mount(HadithShelfGrid, { props: { books, counts: {}, language: 'en', ...props }, global: { plugins: [i18n] } })
}

describe('HadithShelfGrid', () => {
  it('shows the nine books in shelf order, each a button named by the book', () => {
    const wrapper = mountShelf({ books: [...books].reverse() })
    const buttons = wrapper.findAll('button')
    expect(buttons.map(b => b.text())).toEqual(ORDER.map(key => `Book ${key}`))
    expect(buttons[0].attributes('type')).toBe('button')
    // The cover is decoration: nothing on it is read out.
    expect(buttons[0].get('[aria-hidden="true"]').text()).toBe('')
  })

  it('shows no count while it is unknown, never 0', () => {
    const wrapper = mountShelf({ counts: { bukhari: null, muslim: 0, abudawud: 5272 } })
    const [bukhari, muslim, abudawud] = wrapper.findAll('button')
    expect(bukhari.text()).toBe('Book bukhari')
    expect(muslim.text()).toBe('Book muslim')
    expect(abudawud.text()).toContain('5,272')
    expect(abudawud.text()).toContain('narrations')
  })

  it('names the books in Arabic when reading Arabic', () => {
    expect(mountShelf({ language: 'ar' }).get('button').text()).toBe('كتاب bukhari')
  })

  it('reports the chosen book', async () => {
    const wrapper = mountShelf()
    await wrapper.findAll('button')[1].trigger('click')
    expect(wrapper.emitted('select')).toEqual([['muslim']])
  })
})
