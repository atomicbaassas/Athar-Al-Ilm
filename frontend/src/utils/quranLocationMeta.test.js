import { describe, expect, it } from 'vitest'
import { quranLocationInfo } from './quranLocationMeta'

const pageRefs = [
  { page: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 1, verse: 7 } },
  { page: 2, start: { chapter: 2, verse: 1 }, end: { chapter: 2, verse: 5 } },
  { page: 42, start: { chapter: 2, verse: 141 }, end: { chapter: 2, verse: 145 } },
]

const juzRefs = [
  { juz: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 2, verse: 141 } },
  { juz: 2, start: { chapter: 2, verse: 142 }, end: { chapter: 2, verse: 252 } },
]

describe('quranLocationInfo', () => {
  it('reads Al-Fatihah verse 1 page and juz from surah verse metadata', () => {
    const surahs = [{ chapter: 1, verses: [{ verse: 1, page: 1, juz: 1, text: 'x' }] }]
    expect(quranLocationInfo({ chapter: 1, verse: 1, surahs })).toEqual({ page: 1, juz: 1 })
  })

  it('maps Al-Baqarah verse 1 to page 2 and boundary verse 142 to juz 2', () => {
    expect(quranLocationInfo({ chapter: 2, verse: 1, pageRefs, juzRefs })).toEqual({ page: 2, juz: 1 })
    expect(quranLocationInfo({ chapter: 2, verse: 142, pageRefs, juzRefs })).toEqual({ page: 42, juz: 2 })
  })

  it('applies a numeric juzIndex override and defaults verse to 1', () => {
    expect(quranLocationInfo({ chapter: 2, pageRefs, juzIndex: 1 })).toEqual({ page: 2, juz: 1 })
  })

  it('falls back to the first page reference starting in the chapter when range is partial', () => {
    const partial = [{ page: 2, start: { chapter: 2, verse: 1 }, end: { chapter: 2, verse: 5 } }]
    expect(quranLocationInfo({ chapter: 2, verse: 80, pageRefs: partial })).toEqual({ page: 2, juz: null })
  })

  it('never throws on null or malformed inputs and handles numeric verses count', () => {
    expect(quranLocationInfo()).toEqual({ page: null, juz: null })
    expect(quranLocationInfo(null)).toEqual({ page: null, juz: null })
    expect(quranLocationInfo({ chapter: 1, surahs: [{ chapter: 1, verses: 7 }], pageRefs: null, juzRefs: null }))
      .toEqual({ page: null, juz: null })
    expect(quranLocationInfo({
      chapter: 1,
      surahs: [{ chapter: 1, verses: [null, { verse: 'bad', page: -1, juz: 'x' }] }],
      pageRefs: [{ page: '3', start: { chapter: 1, verse: 1 }, end: null }],
    })).toEqual({ page: 3, juz: null })
  })
})
