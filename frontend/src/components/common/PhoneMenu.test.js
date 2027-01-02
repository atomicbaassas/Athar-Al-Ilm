// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import en from '@/i18n/en.json'
import PhoneMenu from './PhoneMenu.vue'

const auth = { isLoggedIn: false, hasAdminAccess: false, can: () => false }
vi.mock('@/stores/auth', () => ({ useAuthStore: () => auth }))

let wrapper
const page = { render: () => null }

async function openAt(path) {
  const router = createRouter({ history: createMemoryHistory(), routes: [
    { path: '/:rest(.*)*', component: page },
  ] })
  router.push(path)
  await router.isReady()
  wrapper = mount(PhoneMenu, {
    attachTo: document.body,
    global: { plugins: [router, createI18n({ legacy: false, locale: 'en', messages: { en } })] },
  })
  await wrapper.get('button[aria-label="Menu"]').trigger('click')
  return router
}
const dialog = () => document.querySelector('[role="dialog"]')
const rows = () => [...dialog().querySelectorAll('a')].filter(a => !a.parentElement.className.includes('hidden')).map(a => a.getAttribute('href'))

afterEach(() => {
  wrapper.unmount()
  Object.assign(auth, { isLoggedIn: false, hasAdminAccess: false })
})

describe('PhoneMenu', () => {
  it('lists the landing page and the four sections for a visitor', async () => {
    await openAt('/quran')
    expect(rows()).toEqual(['/', '/learn', '/quran', '/hadith', '/library', '/login'])
    expect(dialog().querySelector('a[href="/quran"]').getAttribute('aria-current')).toBe('page')
    expect(dialog().querySelector('select')).toBeTruthy()
    expect(dialog().textContent).toContain('Switch to dark mode')
  })

  it('does not repeat the phone bar for a signed-in admin', async () => {
    Object.assign(auth, { isLoggedIn: true, hasAdminAccess: true })
    await openAt('/hadith')
    expect(rows()).toEqual(['/', '/admin', '/dashboard'])
  })

  it('marks Home only on the landing page, and closes on a choice', async () => {
    const router = await openAt('/library')
    expect(dialog().querySelector('a[href="/"]').getAttribute('aria-current')).toBeNull()
    dialog().querySelector('a[href="/"]').click()
    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/'))
    await vi.waitFor(() => expect(dialog()).toBeNull())
  })
})
