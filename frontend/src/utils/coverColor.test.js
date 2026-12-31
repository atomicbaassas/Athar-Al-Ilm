import { describe, it, expect } from 'vitest'
import { coverIndex } from './coverColor'

describe('cover colours', () => {
  it('is stable for a seed and stays within the three covers', () => {
    expect(coverIndex('swala')).toBe(coverIndex('swala'))
    for (let i = 0; i < 50; i++) expect([0, 1, 2]).toContain(coverIndex(`seed-${i}`))
  })

  it('separates siblings', () => {
    expect([0, 1, 2, 3].map(i => coverIndex('swala', i))).toEqual([0, 1, 2, 0])
  })
})
