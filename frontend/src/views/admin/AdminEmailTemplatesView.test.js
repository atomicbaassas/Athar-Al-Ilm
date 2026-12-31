// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { config, mount, flushPromises } from '@vue/test-utils'
import { i18n } from '@/i18n'
import '@/i18n/admin'
import AdminEmailTemplatesView from './AdminEmailTemplatesView.vue'

// The i18n module reads localStorage as it loads, so it needs one before the imports run.
vi.hoisted(() => { globalThis.localStorage = { getItem: () => null, setItem: () => {} } })
config.global.plugins = [i18n]

const { mockAdmin } = vi.hoisted(() => ({ mockAdmin: {} }))

vi.mock('@/api/admin', () => ({ adminApi: mockAdmin }))
vi.mock('@/stores/features', () => ({
  useFeaturesStore: () => ({ isEnabled: () => true }),
}))
vi.mock('@/components/blocks/EmailBlockEditor.vue', () => ({
  default: {
    name: 'EmailBlockEditor',
    emits: ['update:modelValue', 'error'],
    render: () => null,
  },
}))

function deferred() {
  let resolve
  const promise = new Promise(r => { resolve = r })
  return { promise, resolve }
}

const wait = (ms) => new Promise(r => setTimeout(r, ms))

describe('AdminEmailTemplatesView preview', () => {
  it('drops a preview response that arrives after a newer one', async () => {
    const first = deferred()
    const second = deferred()
    mockAdmin.listEmailTemplates = vi.fn().mockResolvedValue([])
    mockAdmin.previewEmailTemplate = vi.fn()
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise)

    const wrapper = mount(AdminEmailTemplatesView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()
    await wrapper.findAll('button').find(b => /new/i.test(b.text())).trigger('click')
    await flushPromises()

    const editor = wrapper.findComponent({ name: 'EmailBlockEditor' })
    editor.vm.$emit('update:modelValue', [{ type: 'text', body: { text: 'one' } }])
    await wait(450)
    editor.vm.$emit('update:modelValue', [{ type: 'text', body: { text: 'two' } }])
    await wait(450)
    expect(mockAdmin.previewEmailTemplate).toHaveBeenCalledTimes(2)

    second.resolve({ html: '<p>NEWER</p>' })
    await flushPromises()
    first.resolve({ html: '<p>OLDER</p>' })
    await flushPromises()

    expect(wrapper.find('iframe').attributes('srcdoc')).toContain('NEWER')
    expect(wrapper.find('iframe').attributes('srcdoc')).not.toContain('OLDER')
  })
})
