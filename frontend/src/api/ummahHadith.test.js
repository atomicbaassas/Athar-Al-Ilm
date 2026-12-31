import { describe, expect, it, vi } from 'vitest'
import { UMMAH_STRONG_COLLECTIONS, ummahHadithApi } from './ummahHadith.js'

describe('ummahHadith api client', () => {
  it('exposes collections/list/one/search and strong-book keys', () => {
    expect(typeof ummahHadithApi.collections).toBe('function')
    expect(typeof ummahHadithApi.list).toBe('function')
    expect(typeof ummahHadithApi.one).toBe('function')
    expect(typeof ummahHadithApi.search).toBe('function')
    expect(UMMAH_STRONG_COLLECTIONS).toContain('bukhari')
    expect(UMMAH_STRONG_COLLECTIONS).not.toContain('dehlawi')
  })

  it('searches across all collections when collection is omitted', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ data: [] }),
    }))
    globalThis.fetch = fetchMock
    await ummahHadithApi.search({ q: 'prayer', limit: 5 })
    const first = fetchMock.mock.calls[0][0]
    expect(first).toContain('/search?q=prayer&limit=5')
    expect(first).not.toContain('collection')

    await ummahHadithApi.search({ collection: 'bukhari', q: 'prayer' })
    const last = fetchMock.mock.calls[fetchMock.mock.calls.length - 1][0]
    expect(last).toContain('collection=bukhari')
  })
})
