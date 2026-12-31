import { expect, it } from 'vitest'

const files = import.meta.glob(['./admin/*.json', './pages/*.json'], { eager: true, import: 'default' })

const flat = (node, at = '') => Object.entries(node).flatMap(([k, v]) => (
  typeof v === 'object' ? flat(v, `${at}${k}.`) : [[at + k, v]]
))
const holes = text => [...new Set([...String(text).matchAll(/\{(\w+)\}/g)].map(m => m[1]))].sort().join()

it.each(Object.entries(files))('%s has the same texts in en, ar and sw', (_, { en, ar, sw }) => {
  const base = flat(en)
  for (const other of [ar, sw]) {
    const texts = Object.fromEntries(flat(other))
    expect(Object.keys(texts).sort()).toEqual(base.map(([k]) => k).sort())
    for (const [key, text] of base) {
      expect(String(texts[key]).trim(), key).not.toBe('')
      expect(holes(texts[key]), key).toBe(holes(text))
    }
  }
})
