// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SegmentedControl from './SegmentedControl.vue'

const options = [{ value: 'none', label: 'Nothing' }, { value: 'en', label: 'English' }, { value: 'sw', label: 'Kiswahili', lang: 'sw' }]

const make = (modelValue = 'en', attrs = {}) => {
  const wrapper = mount(SegmentedControl, {
    attachTo: document.body,
    attrs,
    props: { modelValue, options, label: 'Show with the Arabic', 'onUpdate:modelValue': (value) => wrapper.setProps({ modelValue: value }) },
  })
  return wrapper
}

describe('SegmentedControl', () => {
  it('is a named set of radio buttons with the value chosen', () => {
    const wrapper = make()
    expect(wrapper.find('fieldset legend').text()).toBe('Show with the Arabic')
    const radios = wrapper.findAll('input[type="radio"]')
    expect(radios.map((radio) => radio.element.checked)).toEqual([false, true, false])
    expect(new Set(radios.map((radio) => radio.element.name)).size).toBe(1)
    expect(wrapper.find('[lang="sw"]').text()).toBe('Kiswahili')
    wrapper.unmount()
  })

  it('emits the value of a tapped choice', async () => {
    const wrapper = make()
    await wrapper.findAll('input')[0].setValue()
    expect(wrapper.emitted('update:modelValue')).toEqual([['none']])
    wrapper.unmount()
  })

  it('moves with an arrow key and emits the new value once', async () => {
    const wrapper = make()
    const radios = wrapper.findAll('input')
    await radios[1].trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['sw']])
    expect(document.activeElement).toBe(radios[2].element)
    expect(radios[2].element.checked).toBe(true)
    // Past the last one comes the first again.
    await radios[2].trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['sw'], ['none']])
    wrapper.unmount()
  })

  it('follows the reading direction: in Arabic the left arrow goes on', async () => {
    document.documentElement.dir = 'rtl'
    const wrapper = make()
    await wrapper.findAll('input')[1].trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:modelValue')).toEqual([['sw']])
    wrapper.unmount()
    document.documentElement.dir = ''
  })
})
