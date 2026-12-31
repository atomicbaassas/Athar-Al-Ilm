// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import HadithCard from './HadithCard.vue'

const ARABIC = 'عَنْ عُمَرَ بْنِ الْخَطَّابِ'
const TRANSLATION = 'From Umar ibn al-Khattab'
const EXPLANATION = 'Explanation text in the reader language'

function mountCard(props = {}) {
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  return mount(HadithCard, {
    props,
    global: { plugins: [i18n] },
  })
}

describe('HadithCard', () => {
  it('shows Arabic, translation, the folded explanation, then the facts once', () => {
    const wrapper = mountCard({
      reference: 'HadeethEnc no. 5907',
      arabic: ARABIC,
      translation: TRANSLATION,
      explanation: EXPLANATION,
      grade: 'Authentic',
      facts: [{ label: 'Source', value: 'Agreed upon' }],
    })
    const order = [wrapper.get('[lang="ar"]'), wrapper.get('section p'), wrapper.get('details'), wrapper.get('footer')]
    order.slice(1).forEach((node, i) => {
      expect(order[i].element.compareDocumentPosition(node.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    })
    expect(wrapper.get('[lang="ar"]').attributes('dir')).toBe('rtl')
    expect(wrapper.get('details').element.open).toBe(false)
    expect(wrapper.get('details').text()).toContain(EXPLANATION)
    expect(wrapper.get('h2').text()).toBe('HadeethEnc no. 5907')
    expect(wrapper.get('header span').text()).toBe('Authentic')
    expect(wrapper.get('dd').text()).toBe('Agreed upon')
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

  it('hides the explanation section for book hadith that have no explanation', () => {
    const wrapper = mountCard({ arabic: ARABIC, translation: TRANSLATION, showExplanation: false })
    expect(wrapper.text()).not.toContain(en.hadith.explanation)
  })

  it('shows a skeleton, not missing text, while loading', () => {
    const wrapper = mountCard({ loading: true })
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('[lang="ar"]').exists()).toBe(false)
  })
})
