import { describe, expect, it } from 'vitest'
import en from './en.json'
import ar from './ar.json'
import sw from './sw.json'

const LOCALES = { en, ar, sw }

function lookup(root, dotted) {
  return dotted.split('.').reduce((node, part) => (node == null ? undefined : node[part]), root)
}

function placeholders(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()
}

const REQUIRED = [
  'quran.dua.verseMissing',
  'home.hero.title1',
  'home.hero.title2',
  'home.hero.lead',
  'home.times.inHours',
  'home.times.inMinutes',
  'home.times.place',
  'home.times.rakahs',
  'home.learn.lead',
  'home.learn.start',
  'home.hadith.titleCount',
  'home.footer.madeBy',
  'home.footer.names',
  'home.seoDescription',
]

describe('locale copy parity', () => {
  it.each(REQUIRED)('%s exists in en, ar and sw', (key) => {
    for (const [name, locale] of Object.entries(LOCALES)) {
      expect(lookup(locale, key), `${name}:${key}`).toEqual(expect.any(String))
      expect(lookup(locale, key).trim(), `${name}:${key}`).not.toBe('')
    }
  })

  it.each(REQUIRED)('%s uses the same placeholders in every locale', (key) => {
    const base = placeholders(lookup(en, key))
    expect(placeholders(lookup(ar, key))).toEqual(base)
    expect(placeholders(lookup(sw, key))).toEqual(base)
  })
})
