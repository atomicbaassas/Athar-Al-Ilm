// Every ayah the site ships, read from public/. Fails if a word is split again or a mark has no glyph.
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QURAN_EDITIONS, quranApi, splitAyahWords } from './quran'

const read = path => JSON.parse(readFileSync(`public${path}`, 'utf8'))
const surahs = Array.from({ length: 114 }, (_, i) => i + 1)
const ayat = surahs.flatMap(n => read(`/quran-text/v1/${n}.json`).chapter)
const key = a => `${a.chapter}:${a.verse}`

afterEach(() => vi.unstubAllGlobals())

describe('the Arabic Quran text', () => {
  it('has all 6,236 ayat once', () => {
    expect(ayat).toHaveLength(6236)
    expect(new Set(ayat.map(key)).size).toBe(6236)
  })

  it('has no split word', () => {
    // A word is never a bare final alif, a bare mark, or cut after an open tanwin that an alif follows.
    const split = ayat.filter(a => splitAyahWords(a.text).some(w => /^[اى]?[^\p{Lo}]*$/u.test(w)))
    expect(split.map(key)).toEqual([])
    expect(splitAyahWords(ayat.find(a => key(a) === '2:2').text)).toHaveLength(7)
  })

  it('uses only characters the Quran font was checked to draw', () => {
    const known = /^[ \u00A0ءأؤإئابةتثجحخدذرزسشصضطظعغـفقكلمنهوىي\u064B-\u0657\u065E\u0670\u0671\u06D6-\u06D8\u06DA-\u06DC\u06DE\u06E0-\u06E2\u06E4-\u06EA\u06EC\u06ED]+$/
    expect(ayat.filter(a => !known.test(a.text)).map(key)).toEqual([])
  })

  it('has as many words as the word timings made for it', () => {
    const words = new Map(ayat.map(a => [key(a), splitAyahWords(a.text).length]))
    const wrong = surahs.flatMap(n => read(`/quran-timings/humeid-v2/${String(n).padStart(3, '0')}.json`).verses
      .filter(v => v.segments.length !== words.get(`${n}:${v.verse}`) || v.segments.some((s, i) => s[0] !== i + 1))
      .map(v => `${n}:${v.verse}`))
    expect(wrong).toEqual([])
  })

  it('fills the 604 Mushaf pages, each ayah once and in order', async () => {
    vi.stubGlobal('fetch', async url => ({ ok: true, json: async () => read(url) }))
    const pages = await Promise.all(Array.from({ length: 604 }, (_, i) => quranApi.getPage(QURAN_EDITIONS.ar.id, i + 1)))
    expect(pages.flatMap(p => p.pages).map(key)).toEqual(ayat.map(key))
    expect(pages[603].pages.map(key)).toContain('112:1')
  })
})
