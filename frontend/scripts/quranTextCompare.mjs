// Compares the reader's Arabic edition with QuranEnc's, for docs/QURAN_TEXT_SOURCE.md. Reads only; changes no text.
// Run: node frontend/scripts/quranTextCompare.mjs
const json = async (url) => {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  return res.json()
}

const present = await json('https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions/ara-quranuthmanihaf.min.json')
const now = new Map(present.quran.map(r => [`${r.chapter}:${r.verse}`, r.text]))

const quranEnc = new Map()
const surahs = Array.from({ length: 114 }, (_, i) => i + 1)
await Promise.all(Array.from({ length: 6 }, async () => {
  while (surahs.length) {
    const { result } = await json(`https://quranenc.com/api/v1/translation/sura/english_saheeh/${surahs.shift()}`)
    for (const r of result) quranEnc.set(`${r.sura}:${r.aya}`, r.arabic_text)
  }
}))

// For comparing only: the two encodings of open tanwin count as one, and spaces and U+200F are left out.
const OPEN_TANWIN = { '\u0657': '\u08F0', '\u065E': '\u08F1', '\u0656': '\u08F2' }
const letters = text => text.normalize('NFD')
  .replace(/[\u0656\u0657\u065E]/g, c => OPEN_TANWIN[c])
  .replace(/[\s\u200F]/g, '')
  .normalize('NFD')
// A word is never a bare final alif or alif maqsura, with or without a pause mark.
const pieces = text => text.split(/\s+/).filter(w => /^[اى][^\p{Lo}]*$/u.test(w)).length

const differ = [...now.keys()].filter(key => letters(now.get(key)) !== letters(quranEnc.get(key) || ''))
const split = edition => [...edition.values()].map(pieces).filter(Boolean)
const sum = list => list.reduce((a, b) => a + b, 0)

console.log(`Ayat: present ${now.size}, QuranEnc ${quranEnc.size}`)
console.log(`Split words: present ${sum(split(now))} in ${split(now).length} ayat, QuranEnc ${sum(split(quranEnc))}`)
console.log(`Ayat with other differences: ${differ.length}`)
for (const key of differ) console.log(`${key}\n  present  ${now.get(key)}\n  QuranEnc ${quranEnc.get(key)}`)
