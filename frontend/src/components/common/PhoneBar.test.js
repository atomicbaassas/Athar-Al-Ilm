// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import en from '@/i18n/en.json'
import { routes } from '@/router'
import PhoneBar from './PhoneBar.vue'

const auth = { isLoggedIn: true }
vi.mock('@/stores/auth', () => ({ useAuthStore: () => auth }))

// The real addresses and their meta, without loading the real pages.
const blank = (list) => list.map(({ children, ...route }) => ({
  ...route,
  ...(route.component ? { component: { render: () => null } } : {}),
  ...(children ? { children: blank(children) } : {}),
}))

let wrapper
let box

async function mountBarAt(path) {
  const router = createRouter({ history: createMemoryHistory(), routes: blank(routes) })
  router.push(path)
  await router.isReady()
  wrapper = mount(PhoneBar, {
    attachTo: document.body,
    global: { plugins: [router, createI18n({ legacy: false, locale: 'en', messages: { en } })] },
  })
  return wrapper
}

async function focusTextBox(type = 'text') {
  box = document.createElement('input')
  box.type = type
  document.body.append(box)
  box.focus()
  await nextTick()
}

afterEach(() => {
  wrapper?.unmount()
  box?.remove()
  wrapper = box = null
  auth.isLoggedIn = true
})

describe('PhoneBar', () => {
  it('marks the current section', async () => {
    const w = await mountBarAt('/quran/memorise')
    expect(w.findAll('a').map(a => a.attributes('href'))).toEqual(['/learn', '/quran', '/hadith', '/library'])
    expect(w.findAll('[aria-current="page"]').map(a => a.attributes('href'))).toEqual(['/quran'])
  })

  it.each(['/admin', '/login', '/dashboard'])('is absent on %s', async (path) => {
    expect((await mountBarAt(path)).find('nav').exists()).toBe(false)
  })

  it('is absent for a visitor, who has the sections in the menu', async () => {
    auth.isLoggedIn = false
    expect((await mountBarAt('/quran')).find('nav').exists()).toBe(false)
  })

  it('hides while the keyboard is open, and comes back after', async () => {
    const w = await mountBarAt('/hadith')
    await focusTextBox()
    expect(w.get('nav').isVisible()).toBe(false)
    box.blur()
    await nextTick()
    expect(w.get('nav').isVisible()).toBe(true)
  })

  it('stays for a control that opens no keyboard', async () => {
    const w = await mountBarAt('/hadith')
    await focusTextBox('range')
    expect(w.get('nav').isVisible()).toBe(true)
  })
})
