/**
 * Search over what the sources already return: HadeethEnc titles and book names.
 * Text is only compared, never changed on screen. C-SRC.
 */
export function normalizeForSearch(text) {
  return String(text || '')
    .normalize('NFKD')
    .replace(/[\p{M}\u0640'`‘’ʿʾ]/gu, '')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
}

/** True when every word of the query occurs in the (already normalized) haystack. */
export function matches(haystack, query) {
  return normalizeForSearch(query).split(/\s+/).filter(Boolean).every(word => haystack.includes(word))
}

/** Books whose name, Arabic name or key holds every word. */
export const matchBooks = (books, text) =>
  books.filter(b => matches(normalizeForSearch(`${b.name} ${b.arabic_name} ${b.key}`), text))

export const isArabic = text => /[\u0600-\u06FF]/.test(String(text || ''))

// English translations spell some names with marks that the source search needs typed exactly.
const NAME_SPELLINGS = [
  [/\ba['‘’]?i?sha?h?\b/i, '‘Ā’ishah'],
  [/\buthman\b/i, '‘Uthmān'],
]

export function queryVariants(query) {
  const text = String(query || '').trim()
  const variants = NAME_SPELLINGS.filter(([re]) => re.test(text)).map(([re, spelled]) => text.replace(re, spelled))
  return [...new Set([text, ...variants])]
}

/** Cuts the source's <mark>ed text around its first hit into plain and hit segments. */
export function excerpt(highlighted, before = 50, length = 170) {
  const parts = String(highlighted || '').split(/<\/?mark>/)
  const segments = []
  let room = length
  parts.forEach((part, index) => {
    const hit = index % 2 === 1
    let text = part
    if (index === 0 && parts.length > 1 && text.length > before) {
      text = `…${text.slice(-before).replace(/^\S*\s/, '')}`
    }
    if (room <= 0 || !text) return
    if (text.length > room) text = `${text.slice(0, room)}…`
    room -= text.length
    segments.push({ text, hit })
  })
  return segments
}

/** "bukhari 52" or "nawawi #4" → { name, number }; anything else → null. */
export function parseReference(query) {
  const m = String(query || '').trim().match(/^(\D.*?)\s*#?\s*(\d+(?:\.\d+)?)$/)
  return m ? { name: m[1].trim(), number: m[2] } : null
}

/** Cached title lists per language and topic. A topic comes back in one request. */
export function createTitleIndex({ fetchList }) {
  const cache = new Map()

  function titlesFor(lang, categoryId) {
    const key = `${lang}:${categoryId}`
    if (!cache.has(key)) {
      const request = Promise.resolve(fetchList(lang, categoryId)).then(rows =>
        rows.map(row => ({ id: row.id, title: row.title, key: normalizeForSearch(row.title) })),
      )
      request.catch(() => cache.delete(key))
      cache.set(key, request)
    }
    return cache.get(key)
  }

  /** Every narration under the given topics, once each. */
  async function all(lang, categoryIds) {
    const lists = await Promise.all(categoryIds.map(id => titlesFor(lang, id)))
    return [...new Map(lists.flat().map(row => [String(row.id), row])).values()]
  }

  return { titlesFor, all }
}
