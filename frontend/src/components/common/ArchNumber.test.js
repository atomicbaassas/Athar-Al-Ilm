// @vitest-environment jsdom
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ArchNumber from './ArchNumber.vue'

describe('ArchNumber', () => {
  it('shows the number, and turns marigold when current', async () => {
    const wrapper = mount(ArchNumber, { props: { n: 286 } })
    expect(wrapper.text()).toBe('286')
    expect(wrapper.classes()).not.toContain('bg-highlight')
    await wrapper.setProps({ current: true })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['bg-highlight', 'text-on-highlight']))
  })
})
