// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import PasswordField from './PasswordField.vue'

describe('PasswordField', () => {
  it('starts hidden, and the eye shows and hides what was typed', async () => {
    const wrapper = mount(PasswordField, {
      props: { modelValue: 'secret' },
      attrs: { id: 'pw' },
      global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })] },
    })
    const input = wrapper.find('#pw')
    const eye = wrapper.find('button')
    expect(input.attributes('type')).toBe('password')
    expect(eye.attributes('aria-label')).toBe('Show password')
    // Not a submit button, or the eye would send the form.
    expect(eye.attributes('type')).toBe('button')
    await eye.trigger('click')
    expect(input.attributes('type')).toBe('text')
    expect(input.element.value).toBe('secret')
    expect(eye.attributes('aria-label')).toBe('Hide password')
    await eye.trigger('click')
    expect(input.attributes('type')).toBe('password')
  })
})
