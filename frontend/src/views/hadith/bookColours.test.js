import { describe, expect, it } from 'vitest'
import { UMMAH_STRONG_COLLECTIONS } from '@/api/ummahHadith'
import { BOOK_COLOURS } from './bookColours.js'

describe('book colours', () => {
  it('has one colour for each collection, in shelf order', () => {
    expect(Object.keys(BOOK_COLOURS)).toEqual(UMMAH_STRONG_COLLECTIONS)
  })
})
