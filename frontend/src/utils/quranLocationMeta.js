/**
 * Compute start page & juz for a surah or ayah position from local info references — no extra network needed.
 * rows arrays are our standard quranApi getInfo shapes:
 *   surahs: [{ chapter, verses: [{ verse, page, juz, ... }] | number }]
 *   pageRefs: [{ page, start: { chapter, verse }, end: { chapter, verse } }]
 *   juzRefs:  [{ juz, start: { chapter, verse }, end: { chapter, verse } }]
 *
 * @returns {{ page: number | null, juz: number | null }}
 */
export function quranLocationInfo(options = {}) {
  const { chapter, verse = 1, surahs = [], pageRefs = [], juzRefs = [], juzIndex = null } = options || {}
  const ch = positiveInt(chapter)
  if (!ch) return { page: null, juz: null }
  const v = positiveInt(verse) || 1

  let page = null
  let juz = positiveInt(juzIndex)

  // 1. Per-ayah metadata on the chapter row (when provided as an array of verse objects).
  if (Array.isArray(surahs)) {
    const row = surahs.find(s => positiveInt(s?.chapter) === ch)
    if (row && Array.isArray(row.verses) && row.verses.length) {
      const entry = row.verses.find(item => item && positiveInt(item.verse) === v) || row.verses[0]
      if (entry && typeof entry === 'object') {
        page = positiveInt(entry.page)
        juz = positiveInt(entry.juz) || juz
      }
    }
  }

  const pages = Array.isArray(pageRefs) ? pageRefs : []
  const juzs = Array.isArray(juzRefs) ? juzRefs : []

  // 2. Page from containing page range, else chapter's first page reference.
  if (!page) {
    const match = pages.find(r => inRange(r, ch, v))
    page = positiveInt(match?.page)
  }
  if (!page) {
    const startRow = pages.find(r => positiveInt(r?.start?.chapter) === ch)
    page = positiveInt(startRow?.page)
  }

  // 3. Juz from containing juz range.
  if (!juz) {
    const match = juzs.find(r => inRange(r, ch, v))
    juz = positiveInt(match?.juz)
  }

  return { page: page || null, juz: juz || null }
}

function positiveInt(value) {
  const n = Number(value)
  return Number.isInteger(n) && n > 0 ? n : null
}

function inRange(row, ch, v) {
  const sc = positiveInt(row?.start?.chapter)
  const sv = positiveInt(row?.start?.verse)
  const ec = positiveInt(row?.end?.chapter)
  const ev = positiveInt(row?.end?.verse)
  if (!sc || !sv || !ec || !ev) return false
  const afterStart = ch > sc || (ch === sc && v >= sv)
  const beforeEnd = ch < ec || (ch === ec && v <= ev)
  return afterStart && beforeEnd
}
