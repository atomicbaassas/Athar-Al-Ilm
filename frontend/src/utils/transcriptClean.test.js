import { describe, expect, it } from 'vitest'
import { cleanFragmentText, cleanTranscript } from './transcriptClean'

describe('transcriptClean', () => {
  it('strips SOT tokens, clock ranges, decimal tags, and raw JSON segment dumps', () => {
    const out = cleanFragmentText('<|0.000|> A roll <|2.50|> <i></i> [00:10 --> 00:16] tuto <|endoftext|> {"start":10,"end":14,"text":"Ni mwisho"}')
    expect(out).not.toContain('<|')
    expect(out).not.toContain('<i>')
    expect(out).not.toContain('-->')
    expect(out).toContain('Ni mwisho')
  })

  it('joins broken letter runs without stitching neighbouring words', () => {
    const out = cleanFragmentText('Kwanza s o m a t-a-r-i-f-a na t u n a - p o k e - a vizuri')
    expect(out).toContain('soma')
    expect(out).toContain('tarifa')
    expect(out).toContain('tunapokea')
    expect(out).not.toContain('somanena')
    expect(out).not.toContain('tunapokea vizuri'.split(' ')[0] + 'vizuri')
  })

  it('removes cross-chunk overlaps and collapses phrase loops', () => {
    const { paragraphs } = cleanTranscript({
      text: '',
      segments: [
        { start: 0, end: 5.4, text: 'Tunaendelea na mafunzo mazuri ya leo katika uwanja.' },
        { start: 4.9, end: 10, text: 'mafunzo mazuri ya leo katika uwanja pamoja na watu wengi wengine.' },
        { start: 10.1, end: 15, text: 'Say yes yes yes yes yes wewe wewe wewe wewe neno' },
      ],
    })
    const joined = paragraphs.map(p => p.text).join(' ')
    const repeatedCount = (joined.match(/mafunzo/g) || []).length
    expect(repeatedCount).toBe(1)
    const yesCount = (joined.match(/\byes\b/gi) || []).length
    expect(yesCount).toBeLessThanOrEqual(2)
  })

  it('groups twelve two-second fragments into a few readable paragraphs with coarse timestamps', () => {
    const segs = []
    const phrases = [
      'Kupendana ni muhimu katika jamii.',
      'Tunashukuru kwa kutembelea leo.',
      'Wanafunzi walisoma makitabu.',
      'Mwalimu alitaja sababu zote.',
      'Kila mwanajamii aheshimu amri.',
      'Vikao vya siku hii vilifanikiwa.',
      'Sikate lako hautatupwa tena.',
      'Njia ya utulivu ni bora kabisa.',
      'Kufanya chema kuweka raha.',
      'Ukweli umeingia katika mioyo yetu.',
      'Tunathamini ushirikiano mkubwa huu.',
      'Wazazi walifurahi kuona mapenzi.',
      'Maisha yanatakiwa tabasamu.',
      'Njia mbaya zinaharibu utu.',
      'Turudie kuheshimu amani pamoja.',
      'Lakini keshokutwa tutaendelea zaidi.',
    ]
    for (let i = 0; i < phrases.length; i++) {
      segs.push({ start: i * 3.1, end: i * 3.1 + 2.8, text: phrases[i] })
    }
    const { paragraphs } = cleanTranscript({ segments: segs, text: '' })
    expect(paragraphs.length).toBeGreaterThan(1)
    expect(paragraphs.length).toBeLessThan(8)
    for (const p of paragraphs) {
      expect(Number.isInteger(p.start)).toBe(true)
      expect(p.text.includes('\n')).toBe(false)
      expect(/\d+\.\d+\s*-->.*/.test(p.text)).toBe(false)
    }
  })

  it('produces clean downloadable text and is idempotent across repeated cleaning passes', () => {
    const raw = {
      text: '',
      segments: [
        { start: 0.2, end: 3.4, text: '<|0.00|> Bismillahi hujambo nyako' },
        { start: 3.4, end: 6.2, text: '' },
        { start: 6.1, end: 8.0, text: '[06.1 --> 8.0]' },
        { start: 8.1, end: 12.5, text: 'Tunachokubali ni ukwei wa kitabu' },
        { start: 12.5, end: 14.3, text: 'cha maneno na mafunzo mazuri.' },
      ],
    }
    const first = cleanTranscript(raw)
    expect(first.text.length).toBeGreaterThan(0)
    expect(first.text).not.toContain('<|')
    expect(first.text).not.toContain('-->')

    const second = cleanTranscript({
      segments: first.paragraphs.map(p => ({ start: Math.max(0, p.start || 0), end: (p.start || 0) + 10, text: p.text })),
      text: first.text,
    })
    expect(second.text).toBe(first.text)
  })

  it('cleans plain-text-only transcripts while dropping bare timestamp lines', () => {
    const out = cleanTranscript({
      segments: [],
      text: '00:00 --> 00:03.000\nHaya ni mafunzo halisi.\n[1.00]\nTunaendelea vyema.',
    })
    expect(out.text).toContain('Haya ni mafunzo halisi.')
    expect(out.text).not.toContain('-->')
    expect(out.text).not.toContain('0.00')
    expect(out.paragraphs.every(p => p.start === null)).toBe(true)
  })
})
