import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { progressApi } from './progress'
import { clearSavedPosition, resumePosition, savePosition } from './quranPosition'

vi.mock('./progress', () => ({ progressApi: { getProgress: vi.fn(), saveQuranPosition: vi.fn(() => Promise.resolve()) } }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  const data = new Map()
  vi.stubGlobal('localStorage', {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k),
  })
})
afterEach(() => vi.useRealTimers())

it('keeps the place on the device when signed out', async () => {
  savePosition(2, 142)
  vi.runAllTimers()
  expect(progressApi.saveQuranPosition).not.toHaveBeenCalled()
  expect(await resumePosition()).toEqual({ chapter: 2, verse: 142 })
})

it('sends only the ayah a signed-in learner settles on', () => {
  localStorage.setItem('access_token', 'x')
  savePosition(2, 142)
  savePosition(2, 143)
  vi.runAllTimers()
  expect(progressApi.saveQuranPosition.mock.calls).toEqual([[{ chapter: 2, verse: 143 }]])
})

it('resumes from the account, or the device when offline', async () => {
  localStorage.setItem('access_token', 'x')
  savePosition(2, 142)
  progressApi.getProgress.mockResolvedValueOnce({ quran_position: { chapter: 18, verse: 10 } })
  expect(await resumePosition()).toEqual({ chapter: 18, verse: 10 })
  progressApi.getProgress.mockRejectedValueOnce(new Error('offline'))
  expect(await resumePosition()).toEqual({ chapter: 2, verse: 142 })
})

it('forgets the place on logout, including one about to be sent', async () => {
  localStorage.setItem('access_token', 'x')
  savePosition(2, 142)
  clearSavedPosition()
  vi.runAllTimers()
  expect(progressApi.saveQuranPosition).not.toHaveBeenCalled()
  localStorage.removeItem('access_token')
  expect(await resumePosition()).toBeNull()
})
