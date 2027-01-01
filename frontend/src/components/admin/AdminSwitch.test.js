// @vitest-environment jsdom
import { describe, test, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import AdminSwitch from './AdminSwitch.vue'

describe('AdminSwitch', () => {
  test('tells screen readers its name and state', () => {
    const b = mount(AdminSwitch, { props: { modelValue: true, label: 'Published' } }).get('button')
    expect(b.attributes()).toMatchObject({ type: 'button', role: 'switch', 'aria-checked': 'true', 'aria-label': 'Published' })
    expect(b.classes()).toEqual(expect.arrayContaining(['min-h-11', 'min-w-11']))
  })

  test('a click asks for the opposite value', async () => {
    const w = mount(AdminSwitch, { props: { modelValue: false, label: 'Published' } })
    await w.get('button').trigger('click')
    expect(w.emitted('update:modelValue')).toEqual([[true]])
  })
})
