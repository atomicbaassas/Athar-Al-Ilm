// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { savedHadithApi } from '@/api/savedHadith'
import { useAuthStore } from '@/stores/auth'
import { arabicSize, bookSavedId, isSaved, savedError, savedList, savedRoute, stepArabicSize, syncSaved, toggleSaved } from './savedHadith.js'

vi.mock('@/api/savedHadith', () => ({ savedHadithApi: { list: vi.fn(), add: vi.fn(), remove: vi.fn() } }))
vi.mock('@/api/auth', () => ({ authApi: { logout: async () => {} } }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ reset() {}, loadFlags() {} }) }))

const signIn = id => data.set('access_token', `h.${btoa(JSON.stringify({ user_id: id }))}.s`)
const ids = () => savedList.value.map(row => row.id)

let data
beforeEach(() => {
  data = new Map()
  vi.stubGlobal('localStorage', {
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  })
  savedList.value = []
  syncSaved() // signed out again
  vi.resetAllMocks()
})

describe('saved hadith and the account', () => {
  it('gives a book narration an id of its own that opens it again', () => {
    expect(savedRoute(bookSavedId('bukhari', 1))).toEqual({ path: '/hadith', query: { mode: 'books', book: 'bukhari', n: '1' } })
    expect(savedRoute('1')).toEqual({ path: '/hadith', query: { id: '1' } })
  })

  it('hands the device list over at login, then shows the account list', async () => {
    toggleSaved({ id: '9', title: 'Mine' })
    savedHadithApi.add.mockResolvedValue([{ id: '9', title: 'Mine' }, { id: '3', title: 'Older' }])
    signIn('a')
    await syncSaved()
    expect(savedHadithApi.add).toHaveBeenCalledWith([{ id: '9', title: 'Mine' }])
    expect(ids()).toEqual(['9', '3'])
    expect(data.has('athar-hadith-saved')).toBe(false)
  })

  it('keeps the device list when the hand-over is refused', async () => {
    toggleSaved({ id: '9', title: 'Mine' })
    savedHadithApi.add.mockRejectedValue(new Error('400'))
    savedHadithApi.list.mockResolvedValue([])
    signIn('a')
    await syncSaved()
    expect(savedError.value).toBe(true)
    expect(data.get('athar-hadith-saved')).toContain('Mine')
  })

  it('saves at once and takes it back when the server refuses', async () => {
    savedHadithApi.list.mockResolvedValue([])
    savedHadithApi.add.mockRejectedValue(new Error('500'))
    signIn('a')
    await syncSaved()
    const done = toggleSaved({ id: 'book:bukhari:1', title: 'Sahih al-Bukhari, no. 1' })
    expect(isSaved('book:bukhari:1')).toBe(true)
    await done
    expect(isSaved('book:bukhari:1')).toBe(false)
    expect(savedError.value).toBe(true)
  })

  it('puts an entry back when removing it is refused', async () => {
    savedHadithApi.list.mockResolvedValue([{ id: '3', title: 'Kept' }])
    savedHadithApi.remove.mockRejectedValue(new Error('500'))
    signIn('a')
    await syncSaved()
    const done = toggleSaved({ id: '3' })
    expect(ids()).toEqual([])
    await done
    expect(ids()).toEqual(['3'])
  })

  it('removes the account list on logout and never passes it on', async () => {
    setActivePinia(createPinia())
    savedHadithApi.list.mockResolvedValue([{ id: '3', title: 'A only' }])
    signIn('a')
    await syncSaved()
    await useAuthStore().logout()
    expect(ids()).toEqual([])
    expect(data.has('athar-hadith-saved')).toBe(false)
    savedHadithApi.list.mockResolvedValue([])
    signIn('b')
    await syncSaved()
    expect(savedHadithApi.add).not.toHaveBeenCalled()
    expect(ids()).toEqual([])
  })
})

describe('saved narrations and text size', () => {
  it('saves, unsaves and persists', () => {
    toggleSaved({ id: 12, title: 'Intentions' })
    expect(isSaved('12')).toBe(true)
    expect(data.get('athar-hadith-saved')).toContain('Intentions')
    toggleSaved({ id: '12' })
    expect(isSaved('12')).toBe(false)
  })

  it('keeps arabic size within its three steps', () => {
    arabicSize.value = 1
    stepArabicSize(1)
    stepArabicSize(1)
    expect(arabicSize.value).toBe(2)
    expect(data.get('athar-hadith-ar-size')).toBe('2')
  })
})

describe('Arabic text size', () => {
  const sizeFor = async (stored) => {
    if (stored != null) data.set('athar-hadith-ar-size', stored)
    vi.resetModules()
    return (await import('./savedHadith.js')).arabicSize.value
  }

  it('starts at the middle size until the reader chooses one, and keeps the choice', async () => {
    expect(await sizeFor(null)).toBe(1)
    expect(await sizeFor('0')).toBe(0)
    expect(await sizeFor('2')).toBe(2)
  })
})
