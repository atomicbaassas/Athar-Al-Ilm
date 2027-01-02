// Writes the site's Arabic Quran text: QuranEnc's `arabic_text`, character for character, one file per surah,
// and the first ayah of each Mushaf page. Run: node scripts/quranText.mjs (from frontend/).
// The browser keeps these files for good: when the text has changed, raise the folder (v1 -> v2) here
// and in QURAN_TEXT_BASE (src/api/quran.js). A new text needs the owner's approval (docs/QURAN_TEXT_SOURCE.md).
import { mkdirSync, writeFileSync } from 'node:fs'

const OUT = new URL('../public/quran-text/v1/', import.meta.url)
const KEY = 'english_saheeh' // the Arabic is the same under every translation key checked

const json = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

mkdirSync(OUT, { recursive: true })
const surahs = Array.from({ length: 114 }, (_, i) => i + 1)
let ayat = 0
await Promise.all(Array.from({ length: 6 }, async () => {
  while (surahs.length) {
    const n = surahs.shift()
    const { result } = await json(`https://quranenc.com/api/v1/translation/sura/${KEY}/${n}`)
    const chapter = result.map(r => ({ chapter: Number(r.sura), verse: Number(r.aya), text: r.arabic_text }))
    ayat += chapter.length
    writeFileSync(new URL(`${n}.json`, OUT), `${JSON.stringify({ chapter })}\n`)
  }
}))
if (ayat !== 6236) throw new Error(`Expected 6236 ayat, got ${ayat}`)

const info = await json('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/info.min.json')
const pages = info.pages.references.map(r => [r.start.chapter, r.start.verse, r.end.chapter, r.end.verse])
writeFileSync(new URL('pages.json', OUT), `${JSON.stringify(pages)}\n`)
console.log(`${ayat} ayat, ${pages.length} pages`)
