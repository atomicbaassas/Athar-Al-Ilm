// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { scrollBehavior } from './index'

const to = (path, query = {}) => ({ path, query })

describe('scrolling on the Quran', () => {
  const here = to('/quran', { surah: '2', tab: 'read' })

  it('stays put while the recitation or a share rewrites the ayah', () => {
    expect(scrollBehavior(to('/quran', { surah: '2', ayah: '9', tab: 'read' }), here)).toBe(false)
  })

  it('goes back to where the surah list was left', () => {
    const saved = { left: 0, top: 900 }
    expect(scrollBehavior(to('/quran'), here, saved)).toBe(saved)
    expect(scrollBehavior(to('/quran', { surah: '3' }), here, saved)).toEqual({ top: 0 })
  })

  it('goes to the top for another surah, another Mushaf page or another page of the site', () => {
    expect(scrollBehavior(to('/quran', { surah: '3', ayah: '1', tab: 'read' }), here)).toEqual({ top: 0 })
    expect(scrollBehavior(to('/quran', { surah: '2', page: '3' }), to('/quran', { surah: '2', page: '2' }))).toEqual({ top: 0 })
    expect(scrollBehavior(to('/quran', { surah: '2' }), to('/quran/dua', { surah: '2' }))).toEqual({ top: 0 })
  })
})
