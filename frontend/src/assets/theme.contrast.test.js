import { readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'

const css = readFileSync(new URL('./theme.css', import.meta.url), 'utf8')

/** Channels of every `--role: r g b;` in one selector block of theme.css. */
function channels(selector) {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('\n}', start))
  const out = {}
  for (const [, name, r, g, b] of body.matchAll(/--([a-z-]+):\s*(\d+) (\d+) (\d+);/g)) out[name] = [r, g, b].map(Number)
  return out
}

// Dark inherits every role it does not override from :root, as the browser cascade does.
const themes = {
  light: channels(':root'),
  dark: { ...channels(':root'), ...channels(":root[data-theme='dark']") },
}

/** WCAG 2.x relative luminance of an sRGB channel triple. */
function luminance([r, g, b]) {
  const [R, G, B] = [r, g, b].map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * R + 0.7152 * G + 0.0722 * B
}

/** WCAG contrast ratio between two colour roles in one theme. */
function contrast(theme, fg, bg) {
  const a = luminance(themes[theme][fg])
  const b = luminance(themes[theme][bg])
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

for (const theme of ['light', 'dark']) {
  for (const bg of ['page', 'panel', 'card', 'now']) {
    test(`${theme}: borders and focus on ${bg}`, () => {
      expect(contrast(theme, 'field', bg)).toBeGreaterThanOrEqual(3)
      expect(contrast(theme, 'focus', bg)).toBeGreaterThanOrEqual(3)
    })
    test(`${theme}: text on ${bg}`, () => {
      for (const role of ['heading', 'body', 'quiet']) expect(contrast(theme, role, bg)).toBeGreaterThanOrEqual(4.5)
    })
  }
  test(`${theme}: button text`, () => {
    for (const role of ['danger', 'navy', 'highlight']) expect(contrast(theme, `on-${role}`, role)).toBeGreaterThanOrEqual(4.5)
  })
}
