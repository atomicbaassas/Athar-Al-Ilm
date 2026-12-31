// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'

describe('theme', () => {
  let dark
  beforeEach(() => {
    vi.resetModules()
    const store = {}
    vi.stubGlobal('localStorage', { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } })
    dark = true
    window.matchMedia = () => ({ matches: dark, addEventListener: () => {} })
  })

  it('follows the device until the visitor chooses, then remembers', async () => {
    const { startTheme, useTheme } = await import('./useTheme')
    startTheme()
    expect(document.documentElement.dataset.theme).toBe('dark')
    useTheme().toggle()
    expect(document.documentElement.dataset.theme).toBe('light')
    startTheme()
    expect(useTheme().theme.value).toBe('light')
  })

  it('keeps admin light without losing the choice', async () => {
    const { startTheme, setLightOnly } = await import('./useTheme')
    startTheme()
    setLightOnly(true)
    expect(document.documentElement.dataset.theme).toBe('light')
    setLightOnly(false)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
