// Runtime cleaner for imported ASR lecture transcripts.
// Cleans live documents already in the database without needing a GPU re-run or backend import pass:
// - strips embedded Whisper <|...|> tokens, [hh:mm --> mm:ss] ranges, decimal clock tags and raw JSON dumps
// - joins broken single-letter runs and collapses repetitive ASR loops
// - removes cross-segment chunk overlaps and merges 2-second fragments into readable paragraphs.

const SPECIAL_RE = /<\|[^<>]{0,40}\|>/g
const RANGE_RE = /[\[(]?\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}(?:[.:]\d{1,3})?\s*(?:-->|->|→|–)\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}(?:[.:]\d{1,3})?\s*[\])]?/gi
const CLOCK_RE = /(?<![\d:])00:\d{2}(?:\.\d{1,3})?(?!\d)|(?<![\d:])\d{1,3}:\d{2}\.\d{1,3}(?!\d)/g
const BRACKET_SEC_RE = /[\[{(]\s*\d{1,4}\.\d{1,4}\s*[\])}]/g
const EMPTY_BRACKET_RE = /[\[{(]\s*[\])}]/g
const JSON_SEG_RE = /\{[^{}]*?['"](?:start|end)['"][^{}]*?\}/g
const JSON_TEXT_FIELD_RE = /"text"\s*:\s*"((?:[^"\\]|\\.)*)"/g
// Safe across modern Chromium/Firefox/WebKit: no lookbehind over arbitrary unicode.
const LETTER_RUN_RE = /(^|[^A-Za-z0-9])((?:[A-Za-z](?:\s+|\s*-\s*)){2,}[A-Za-z])(?![A-Za-z0-9])/g

function normToken(tok) {
  return String(tok || '').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase()
}

function wordsReadable(text) {
  return /[A-Za-z\u00C0-\u024F\u0600-\u06FF]/.test(text || '')
}

function unquoteJsonField(escaped) {
  try {
    return JSON.parse(`"${escaped}"`)
  } catch {
    return escaped
  }
}

export function recoverJsonText(input) {
  const s = String(input || '')
  if (!s.includes('text') || (!s.includes('start') && !s.includes('end'))) return s
  const replaced = s.replace(JSON_SEG_RE, (blob) => {
    const fields = []
      for (const m2 of blob.matchAll(JSON_TEXT_FIELD_RE)) {
      fields.push(unquoteJsonField(m2[1]))
    }
    return fields.join(' ')
  }).replace(/\s+/g, ' ').trim()

  if (replaced.startsWith('[') && replaced.includes('"text"')) {
    try {
      const parsed = JSON.parse(replaced)
      if (Array.isArray(parsed)) {
        const values = parsed.filter(r => r && typeof r === 'object' && r.text).map(r => String(r.text))
        if (values.length) return values.join(' ')
      }
    } catch { /* keep parallel clean string */ }
  }
  return replaced
}

function fixLetters(text) {
  return text.replace(LETTER_RUN_RE, (_full, lead, run) => {
    const letters = run.match(/[A-Za-z]/g) || []
    return `${lead}${letters.join('')}`
  })
}

function collapseLoops(tokens) {
  const out = []
  for (const token of tokens) {
    if (!token) continue
    out.push(token)
    for (const k of [3, 2, 1]) {
      while (out.length >= k * 3) {
        const last = Math.max(out.slice(out.length - k).map(normToken).join('').length, 0)
        const a = out.slice(out.length - k).map(normToken)
        const b = out.slice(out.length - 2 * k, out.length - k).map(normToken)
        const c = out.slice(out.length - 3 * k, out.length - 2 * k).map(normToken)
        if (!a.every(Boolean)) break
        if ((k === 1 && last >= 3) || (k > 1 && last >= 4)) {
          if (a.join() === b.join() && a.join() === c.join()) {
            out.length = out.length - k
            continue
          }
        }
        break
      }
    }
  }
  return out
}

export function cleanFragmentText(raw) {
  let s = recoverJsonText(String(raw ?? '')).replace(/\u0000/g, ' ').replace(/[\r\n\t]/g, ' ')
  s = s.replace(/<\/?(?:br|i|b|u|em|strong|span)(?:\s[^>]*)?>/gi, ' ')
  for (const re of [SPECIAL_RE, RANGE_RE, BRACKET_SEC_RE, CLOCK_RE, EMPTY_BRACKET_RE]) {
    re.lastIndex = 0
    s = s.replace(re, ' ')
  }
  s = s.replace(/[♩♪♫♬♭♯]/g, ' ')
  s = s.replace(EMPTY_BRACKET_RE, ' ')
  if (!wordsReadable(s)) return ''

  s = fixLetters(s)
  s = s.replace(/\s+([,.;:!?،؛])/g, '$1')
  s = s.replace(/\.{2,}/g, '…').replace(/([،,;])\1+/g, '$1')
  s = collapseLoops(s.split(' ').filter(Boolean)).join(' ')
  s = s.replace(/\s+([,.;:!?،؛])/g, '$1').replace(EMPTY_BRACKET_RE, ' ')
  return s.trim()
}

export function stripOverlap(prevText, nextTokens, allowOverlap = true) {
  if (!allowOverlap) return nextTokens
  const prev = String(prevText || '').split(/\s+/).filter(Boolean)
  if (prev.length < 2 || nextTokens.length < 2) return nextTokens
  for (let k = Math.min(12, prev.length, nextTokens.length); k >= 2; k -= 1) {
    const tail = prev.slice(prev.length - k).map(normToken)
    const head = nextTokens.slice(0, k).map(normToken)
    if (tail.every(Boolean) && tail.every((v, i) => v === head[i])) {
      const letters = tail.join('').length
      if (letters >= 14 || k >= 4) return nextTokens.slice(k)
    }
  }
  const lastP = prev[prev.length - 1] || ''
  if ((lastP.endsWith('-') || lastP.endsWith('–')) && nextTokens[0] && nextTokens[0].charAt(0) === nextTokens[0].charAt(0).toLowerCase()) {
    const a = lastP.replace(/[-–]+$/, '')
    if (a.length >= 2) return [`${a}${nextTokens[0]}`, ...nextTokens.slice(1)]
  }
  return nextTokens
}

export function cleanSegments(rawSegments) {
  if (!Array.isArray(rawSegments)) return []
  const clean = []
  for (const row of rawSegments) {
    if (!row || typeof row !== 'object') continue
    const start = Number(row.start)
    const end = Number(row.end)
    let text = cleanFragmentText(row.text)
    if (!text) continue
    if (clean.length) {
      const gap = (Number.isFinite(Number(row.start)) ? Number(row.start) : clean[clean.length - 1].end) - clean[clean.length - 1].end
      text = cleanFragmentText(stripOverlap(clean[clean.length - 1].text, text.split(/\s+/), gap <= 0.3).join(' '))
    }
    if (text) {
      clean.push({
        start: Number.isFinite(start) && start >= 0 ? Math.round(start * 100) / 100 : (clean[clean.length - 1]?.end || 0),
        end: Number.isFinite(end) ? Math.max(Number.isFinite(start) ? start : 0, end) : (clean[clean.length - 1]?.end || start || 0),
        text,
        hasTime: typeof row.start !== 'undefined' && row.start !== null && Number.isFinite(Number(row.start)),
      })
    }
  }
  return clean
}

function finishSentence(text) {
  let s = String(text || '').trim().replace(/[,،;؛:]+$/, '')
  if (!s) return ''
  s = s.replace(/…$/, '')
  if (!'.!?'.includes(s.charAt(s.length - 1))) s += '.'
  s = s.charAt(0).toUpperCase() + s.slice(1)
  s = s.replace(/([.!?])\s+([a-z])/g, (_m, p, l) => p + ' ' + l.toUpperCase())
  return s
}

function expandSentences(segments) {
  const pieces = []
  for (const seg of segments || []) {
    const parts = collectSentences(seg.text)
    if (!parts.length) continue
    const totalCh = parts.reduce((n, p) => n + p.length, 0) || 1
    const spanMs = Math.max(0, (Number(seg.end) || 0) - (Number(seg.start) || 0))
    let cursor = seg.start || 0
    parts.forEach((p, i) => {
      const dur = spanMs * (p.length / totalCh)
      const end = i === parts.length - 1 ? (seg.end || (cursor + dur)) : cursor + dur
      pieces.push({ start: cursor, end, text: p })
      cursor = end
    })
  }
  return pieces
}

function collectSentences(text) {
  const s = String(text || '').trim()
  if (!s) return []
  // Unicode regex lookbehind is supported in all supported browsers; fallback-safe manual splitter via matchAll.
  const out = []
  let startIdx = 0
  for (let i = 0; i < s.length; i++) {
    if ('.!?؟…'.includes(s[i]) && (i + 1 === s.length || /\s/.test(s[i + 1]))) {
      const chunk = s.slice(startIdx, i + 1).trim()
      if (chunk) out.push(chunk)
      startIdx = i + 1
      while (startIdx < s.length && /\s/.test(s[startIdx])) startIdx++
      i = startIdx - 1
    }
  }
  const rest = s.slice(startIdx).trim()
  if (rest) out.push(rest)
  return out
}

export function paragraphsFromSegments(segments, maxWords = 52) {
  const pieces = expandSentences(segments)
  const paras = []
  let buf = []
  let startT = null
  let prevEnd = 0

  const flush = () => {
    if (!buf.length) return
    const t = finishSentence(buf.join(' '))
    if (t) paras.push({ start: Math.round(startT || 0), text: t })
    buf = []
    startT = null
  }

  for (const part of pieces) {
    const startS = Number(part.start) || 0
    const endS = Number(part.end) || startS
    const gap = startS - prevEnd
    const curWords = buf.join(' ').split(/\s+/).filter(Boolean).length
    if (buf.length && gap >= 2.8 && curWords >= 14) flush()
    const beforeWords = buf.join(' ').split(/\s+/).filter(Boolean).length
    if (buf.length && beforeWords >= maxWords) flush()
    prevEnd = endS
    if (startT === null) startT = startS
    buf.push(part.text)
    const words = buf.join(' ').split(/\s+/).filter(Boolean).length
    const endsPunct = /[.!?؟…]$/.test(part.text)
    if (words >= maxWords || (endsPunct && words >= 38)) flush()
  }
  flush()
  return paras
}

function fallbackParagraphs(text) {
  const raw = String(text || '').replace(/\r/g, '\n')
  const seeded = raw.split(/\n+/).map(line => cleanFragmentText(line)).filter(Boolean)
  // Merge lines into complete-sentence-sized paragraphs preserving per-paragraph flow.
  const paras = []
  let buf = []
  const flush = () => {
    const t = finishSentence(buf.join(' '))
    if (t) paras.push({ start: null, text: t })
    buf = []
  }
  for (const orig of seeded) {
    let line = orig
    if (buf.length) {
      const dropped = stripOverlap(buf[buf.length - 1], line.split(/\s+/), false)
      line = cleanFragmentText(dropped.join(' '))
    }
    if (!line) continue
    buf.push(line)
    const wc = buf.join(' ').length
    if (wc >= 340 || /[.!?؟…]["»)]?$/.test(line)) {
      if (line.split(/\s+/).length >= 10 || buf.length >= 4) flush()
      else if (wc >= 300) flush()
    }
  }
  flush()
  return paras
}

/**
 * Display-ready clean transcript.
 * Returns { paragraphs: Array<{start:number|null, text:string}>, text: string }.
 */
export function cleanTranscript(transcript) {
  if (!transcript) return { paragraphs: [], text: '' }
  const cleanedSegs = cleanSegments(transcript.segments)
  const seq = cleanedSegs.length
    ? paragraphsFromSegments(cleanedSegs)
    : fallbackParagraphs(transcript.text)

  const paragraphs = seq
  const cleanText = paragraphs.map(p => p.text).join('\n\n')
  return { paragraphs, text: cleanText }
}
