// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import ar from './ar.json'

let i18n, setLocale, loadLocale, startLocale

beforeEach(async () => {
  const saved = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (key) => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, String(value)),
  })
  document.documentElement.dir = ''
  vi.resetModules()
  ;({ i18n, setLocale, loadLocale, startLocale } = await import('./index'))
})

afterEach(() => {
  vi.doUnmock('./ar.json')
  vi.unstubAllGlobals()
})

test('starts with English only', () => {
  expect(i18n.global.availableLocales).toEqual(['en'])
})

test('setLocale loads Arabic, then switches text and direction', async () => {
  expect(await setLocale('ar')).toBe(true)
  expect(i18n.global.t('nav.learn')).toBe(ar.nav.learn)
  expect(document.documentElement.dir).toBe('rtl')
})

test('the last of two quick choices wins', async () => {
  const first = setLocale('sw')
  const second = setLocale('en')
  expect(await first).toBe(false)
  expect(await second).toBe(true)
  expect(i18n.global.locale.value).toBe('en')
})

test('loading a language keeps admin texts already added', async () => {
  i18n.global.mergeLocaleMessage('sw', { admin: { probe: 'x' } })
  await loadLocale('sw')
  expect(i18n.global.getLocaleMessage('sw').admin.probe).toBe('x')
  expect(i18n.global.getLocaleMessage('sw').nav).toBeDefined()
})

test('a failed file opens the page in English, left to right', async () => {
  vi.doMock('./ar.json', () => { throw new Error('offline') })
  localStorage.setItem('athar-locale', 'ar')
  await startLocale()
  expect(i18n.global.locale.value).toBe('en')
  expect(document.documentElement.dir).toBe('ltr')
  expect(localStorage.getItem('athar-locale')).toBe('ar')
  vi.doUnmock('./ar.json')
  expect(await setLocale('ar')).toBe(true)
})
