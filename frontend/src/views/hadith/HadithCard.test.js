// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithCard from './HadithCard.vue'

const ARABIC = 'عَنْ عُمَرَ بْنِ الْخَطَّابِ'
const TRANSLATION = 'From Umar ibn al-Khattab'
const EXPLANATION = 'Explanation text in the reader language'

function mountCard(props = {}, { wide = false } = {}) {
  window.matchMedia = () => ({ matches: wide, addEventListener() {}, removeEventListener() {} })
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  return mount(HadithCard, {
    props,
    global: { plugins: [i18n] },
  })
}

const sections = wrapper => wrapper.findAll('fieldset input').map(i => i.attributes('value'))

afterEach(() => {
  delete window.matchMedia
})

describe('HadithCard', () => {
  it('shows the title, Arabic and translation, with the explanation behind the section control', async () => {
    const wrapper = mountCard({
      reference: 'HadeethEnc no. 5907',
      heading: 'A title from the source',
      titled: true,
      arabic: ARABIC,
      translation: TRANSLATION,
      explanation: EXPLANATION,
      benefits: ['A benefit'],
      section: 'hadith',
    })
    expect(wrapper.get('h1').text()).toBe('A title from the source')
    expect(wrapper.get('[lang="ar"]').attributes('dir')).toBe('rtl')
    expect(sections(wrapper)).toEqual(['hadith', 'explanation', 'benefits'])
    const explanation = wrapper.get('[data-section="explanation"]')
    expect(explanation.element.style.display).toBe('none')

    await wrapper.get('input[value="explanation"]').trigger('change')
    expect(wrapper.emitted('update:section')).toEqual([['explanation']])

    await wrapper.setProps({ section: 'explanation' })
    expect(explanation.element.style.display).toBe('')
    expect(wrapper.get('[data-hadith-text]').element.style.display).toBe('none')
  })

  it('shows the source Arabic exactly', () => {
    const source = 'قَالَ : " إِنَّمَا  الأَعْمَالُ بِالنِّيَّاتِ "\nوفي لفظ'
    const wrapper = mountCard({ arabic: source })
    expect(wrapper.get('[lang="ar"]').element.textContent).toBe(source)
  })

  it('shows the grade and attribution in exactly the source words', () => {
    const wrapper = mountCard({ arabic: ARABIC, grade: 'Sahihi', attribution: 'Muttafaqun alaihi' })
    expect(wrapper.findAll('[data-pill]').map(p => p.text())).toEqual(['Sahihi', 'Muttafaqun alaihi'])
  })

  it('lists every book under Also in', () => {
    const alsoBooks = ['Sahih al-Bukhari, no. 1 · vol. 1, p. 6', 'Sahih Muslim', 'Sunan Abu Dawud']
    const wrapper = mountCard({ arabic: ARABIC, alsoBooks })
    const text = wrapper.text()
    expect(text).toContain(en.hadith.alsoIn)
    for (const entry of alsoBooks) expect(text).toContain(entry)
  })

  it('says plainly when a translation is missing, and keeps the Arabic text', () => {
    const wrapper = mountCard({
      arabic: ARABIC,
      translationNote: 'No Kiswahili translation for this narration. The Arabic text is shown.',
      explanationNote: 'No Kiswahili explanation for this narration yet.',
    })
    expect(wrapper.find('[lang="ar"]').text()).toBe(ARABIC)
    expect(wrapper.text()).toContain('No Kiswahili translation for this narration.')
    expect(wrapper.text()).toContain('No Kiswahili explanation for this narration yet.')
  })

  it('has no section control or side panel for book hadith, whose source has no explanation', () => {
    for (const wide of [false, true]) {
      const wrapper = mountCard({ arabic: ARABIC, translation: TRANSLATION }, { wide })
      expect(wrapper.find('fieldset').exists()).toBe(false)
      expect(wrapper.find('aside').exists()).toBe(false)
      expect(wrapper.text()).not.toContain(en.hadith.explanation)
    }
  })

  it('offers no section that has no content', () => {
    const wrapper = mountCard({ arabic: ARABIC, explanation: EXPLANATION })
    expect(sections(wrapper)).toEqual(['hadith', 'explanation'])
    expect(wrapper.text()).not.toContain(en.hadith.benefits)
  })

  it('on a wide screen keeps the hadith and puts the explanation in a side panel', async () => {
    const wrapper = mountCard({ arabic: ARABIC, explanation: EXPLANATION, benefits: ['A benefit'], section: 'hadith' }, { wide: true })
    await flushPromises()
    expect(wrapper.get('[data-hadith-text]').element.style.display).toBe('')
    const panel = wrapper.get('aside')
    expect(panel.findAll('input').map(i => i.attributes('value'))).toEqual(['explanation', 'benefits'])
    expect(panel.get('input[value="explanation"]').element.checked).toBe(true)
    expect(panel.get('[data-section="explanation"]').element.style.display).toBe('')
  })

  it('shows a skeleton, not missing text, while loading', () => {
    const wrapper = mountCard({ loading: true })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[lang="ar"]').exists()).toBe(false)
  })
})
