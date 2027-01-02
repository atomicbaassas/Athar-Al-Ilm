// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import SheetPanel from './SheetPanel.vue'

const dialog = () => document.querySelector('[role="dialog"]')
const press = async (key) => {
  document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  await flushPromises()
}

let wrapper
/** A page with the button that opens the panel, as a screen would use it. */
async function open({ width, modal = false }) {
  vi.stubGlobal('matchMedia', () => ({ matches: width >= 1024, addEventListener() {}, removeEventListener() {} }))
  const closed = vi.fn()
  const Page = defineComponent(() => {
    const shown = ref(false)
    return () => [
      h('button', { id: 'opener', onClick: () => { shown.value = true } }, 'Settings'),
      shown.value && h(SheetPanel, { title: 'Reader settings', modal, onClose: () => { closed(); shown.value = false } }, () => h('input')),
    ]
  })
  wrapper = mount(Page, { attachTo: document.body, global: { plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })] } })
  const opener = document.getElementById('opener')
  opener.focus()
  opener.click()
  await flushPromises()
  await nextTick()
  return { closed, opener }
}

afterEach(() => {
  wrapper.unmount()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SheetPanel', () => {
  for (const [name, settings] of [['a phone', { width: 360 }], ['a computer, modal', { width: 1440, modal: true }]]) {
    it(`on ${name} is modal, closes once on Escape and gives the focus back`, async () => {
      const { closed, opener } = await open(settings)
      expect(dialog().getAttribute('aria-modal')).toBe('true')
      expect(document.activeElement).toBe(dialog())
      expect(document.body.style.overflow).toBe('hidden')
      await press('Escape')
      expect(closed).toHaveBeenCalledTimes(1)
      expect(dialog()).toBeNull()
      expect(document.activeElement).toBe(opener)
      expect(document.body.style.overflow).toBe('')
    })
  }

  it('keeps Tab inside when the last thing in it is a group of radio buttons', async () => {
    // jsdom lays nothing out; the focus trap skips what has no offsetParent.
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body)
    await open({ width: 360 })
    dialog().lastElementChild.innerHTML = '<input type="radio" name="speed" value="1" checked><input type="radio" name="speed" value="2">'
    // The browser treats the chosen one as the last stop of the group.
    dialog().querySelector('input:checked').focus()
    await press('Tab')
    expect(document.activeElement.getAttribute('aria-label')).toBe('Close')
    vi.restoreAllMocks()
  })

  it('beside the page at 1440px is not modal: the page still scrolls, and Escape and focus still work', async () => {
    const { closed, opener } = await open({ width: 1440 })
    expect(dialog().hasAttribute('aria-modal')).toBe(false)
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(dialog())
    dialog().querySelector('input').focus()
    await press('Escape')
    expect(closed).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(opener)
  })

  it('does not pull the focus back when the person has moved on to the page', async () => {
    await open({ width: 1440 })
    const elsewhere = document.body.appendChild(document.createElement('button'))
    elsewhere.focus()
    await press('Escape')
    expect(dialog()).not.toBeNull()
    wrapper.unmount()
    expect(document.activeElement).toBe(elsewhere)
  })

  it('is named by its title, and closes from the button and, when modal, from the backdrop', async () => {
    const { closed } = await open({ width: 360 })
    const title = document.getElementById(dialog().getAttribute('aria-labelledby'))
    expect(title.textContent).toBe('Reader settings')
    document.querySelector('[data-backdrop]').click()
    await flushPromises()
    expect(closed).toHaveBeenCalledTimes(1)
    document.getElementById('opener').click()
    await flushPromises()
    dialog().querySelector('button[aria-label="Close"]').click()
    await flushPromises()
    expect(closed).toHaveBeenCalledTimes(2)
  })
})
