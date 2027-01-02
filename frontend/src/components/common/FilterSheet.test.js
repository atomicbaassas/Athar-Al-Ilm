// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import FilterSheet from './FilterSheet.vue'

let wrapper
const sort = () => ({ label: 'Sort', model: ref('a'), off: 'a', options: [{ value: 'a', label: 'Newest' }, { value: 'b', label: 'Oldest' }] })
const kind = () => ({ label: 'Kind', model: ref(''), off: '', options: [{ value: '', label: 'All' }, { value: 'x', label: 'Books' }] })
const dialog = () => document.querySelector('[role="dialog"]')
const opener = () => wrapper.get('button')

function mountWith(groups) {
  wrapper = mount(FilterSheet, { attachTo: document.body, props: { groups }, global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })] } })
}
async function tap(name) {
  [...dialog().querySelectorAll('button')].find((b) => b.textContent.trim() === name).click()
  await flushPromises()
}

afterEach(() => wrapper.unmount())

describe('FilterSheet', () => {
  it('closes on a choice when there is one group', async () => {
    const group = sort()
    mountWith([group])
    await opener().trigger('click')
    expect(dialog().querySelector('[aria-pressed="true"]').textContent.trim()).toBe('Newest')
    await tap('Oldest')
    expect(group.model.value).toBe('b')
    expect(dialog()).toBeNull()
  })

  it('stays open with more groups, counts what is set, and resets it', async () => {
    const groups = [sort(), kind()]
    mountWith(groups)
    await opener().trigger('click')
    expect(dialog().textContent).not.toContain('Reset filters')
    await tap('Oldest')
    await tap('Books')
    expect(opener().attributes('aria-label')).toBe('Filters, 2 on')
    await tap('Reset filters')
    expect(groups.map((g) => g.model.value)).toEqual(['a', ''])
    expect(dialog()).toBeNull()
  })

  it('shows no button when there is nothing to choose', () => {
    mountWith([{ ...sort(), options: [{ value: 'a', label: 'Newest' }] }])
    expect(wrapper.find('button').exists()).toBe(false)
  })
})
