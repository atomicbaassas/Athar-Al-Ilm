import { describe, expect, it } from 'vitest'
import legal from './pages/legal.json'

/** What the policy must say, because the site does it. */
describe.each(Object.entries(legal))('privacy policy, %s', (_locale, { privacy }) => {
  it('names every outside service the browser connects to, and no other', () => {
    for (const name of ['Google', 'YouTube', 'EveryAyah', 'Quran.com', 'Cloudflare']) expect(privacy.sharing).toContain(name)
    expect(JSON.stringify(privacy)).not.toMatch(/Google Analytics|ipapi/)
  })

  it('covers location, recitation recordings, event sign-ups and what stays after deletion', () => {
    for (const key of ['location', 'recordings', 'events', 'deletion']) expect(privacy[key], key).toBeTruthy()
  })
})
