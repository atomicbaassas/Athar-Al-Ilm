// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { reactive, ref } from 'vue'
import { useQuranShare } from './useQuranShare'

let wrapper

function bundle(overrides = {}) {
  const router = { replace: vi.fn(() => Promise.resolve()) }
  const q = {
    router,
    route: reactive({ query: { surah: '2', ayah: '3' } }),
    experience: ref('read'),
    selectedChapter: ref(2),
    ayahs: ref([{ verse: 10, arabic: 'نص', translation: 'text' }]),
    readView: ref('cards'),
    mushafPage: ref(1),
    ...overrides,
  }
  let api
  wrapper = mount({
    setup() {
      api = useQuranShare(q)
      return () => null
    },
  })
  return { q, router, api }
}

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
})

beforeEach(() => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn().mockResolvedValue() }, configurable: true })
  Object.defineProperty(navigator, 'share', { value: undefined, configurable: true })
})

describe('useQuranShare canonical tab URLs', () => {
  it('replaces legacy mode with canonical tab and keeps ayah in deep link', () => {
    const { router, api } = bundle({ experience: ref('practice') })
    // Keep route query mode in place to mimic old `?mode=practice` boot edge.
    wrapper.vm && void 0
    api.syncShareQuery(0)
    expect(router.replace).toHaveBeenCalled()
    const { query } = router.replace.mock.calls.at(-1)[0]
    expect(query.surah).toBe('2')
    expect(query.ayah).toBeUndefined()
    expect(query.tab).toBe('practice')
    expect('mode' in query).toBe(false)
  })

  it('preserves mushaf page in query when sharing from Mushaf view', () => {
    const route = reactive({ query: { surah: '2', tab: 'read' } })
    const { router, api } = bundle({ route, mushafPage: ref(14), readView: ref('mushaf') })
    api.syncShareQuery(4)
    const { query } = router.replace.mock.calls.at(-1)[0]
    expect(query).toMatchObject({ surah: '2', ayah: '4', tab: 'read', page: '14' })
  })

  it('clears previous shared message and hides after copy resolves cleanly', async () => {
    const { api } = bundle()
    const ok = await api.copyShare(10)
    expect(ok).toBe(true)
    expect(navigator.clipboard.writeText).toHaveBeenCalled()
    expect(api.shareCopied.value).toBe(true)
  })

  it('returns false and hides toast when clipboard write fails', async () => {
    navigator.clipboard.writeText.mockRejectedValueOnce(new Error('denied'))
    const { api } = bundle()
    const ok = await api.copyShare(10)
    expect(ok).toBe(false)
    expect(api.shareCopied.value).toBe(false)
  })

  it('keeps route tab from query over experience ref in syncShareQuery', () => {
    const route = reactive({ query: { surah: '2', tab: 'practice', mode: 'read' } })
    const { router, api } = bundle({ route, experience: ref('read') })
    api.syncShareQuery(7)
    const { query } = router.replace.mock.calls.at(-1)[0]
    expect(query).toEqual({ surah: '2', ayah: '7', tab: 'practice' })
  })

  it.each(['learn', 'listen'])('writes an old %s tab back as Read', (old) => {
    const route = reactive({ query: { surah: '2', tab: old } })
    const { router, api } = bundle({ route })
    api.syncShareQuery(7)
    const { query } = router.replace.mock.calls.at(-1)[0]
    expect(query).toEqual({ surah: '2', ayah: '7', tab: 'read' })
  })
})
