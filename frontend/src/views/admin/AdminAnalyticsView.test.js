// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { config, mount, flushPromises } from '@vue/test-utils'
import AdminAnalyticsView from './AdminAnalyticsView.vue'
import { i18n } from '@/i18n'
import '@/i18n/admin'

// The i18n module reads localStorage on import.
vi.hoisted(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }))
config.global.plugins = [i18n]

const { getAdminLessonStats } = vi.hoisted(() => ({ getAdminLessonStats: vi.fn() }))
vi.mock('@/api/progress', () => ({ progressApi: { getAdminLessonStats } }))
const { getAdmin } = vi.hoisted(() => ({ getAdmin: vi.fn(async () => ({ days: 28, results: [] })) }))
vi.mock('@/api/vitals', () => ({ vitalsApi: { getAdmin } }))

const none = { p75: null, count: 0 }

async function open(lessons = []) {
  getAdminLessonStats.mockResolvedValue(lessons)
  const wrapper = mount(AdminAnalyticsView)
  await flushPromises()
  return wrapper
}

describe('AdminAnalyticsView', () => {
  it('opens a lesson from a button in its row, loading the detail once', async () => {
    getAdminLessonStats.mockImplementation(async slug => slug
      ? { lesson_slug: slug, completion_count: 3, quiz_stats: {} }
      : [{ lesson_slug: 'intro', completion_count: 3 }])
    const wrapper = mount(AdminAnalyticsView)
    await flushPromises()

    const button = wrapper.get('tbody button')
    expect(button.attributes('type')).toBe('button')
    expect(button.text()).toContain('intro')
    await button.trigger('click')
    await flushPromises()

    expect(getAdminLessonStats.mock.calls.filter(([slug]) => slug === 'intro')).toHaveLength(1)
  })

  it('shows page speed for phone and desktop, saying in words whether each target is met', async () => {
    getAdmin.mockResolvedValueOnce({ days: 28, results: [
      { page: 'all', device: 'phone', lcp: { p75: 2500, count: 40 }, inp: { p75: 250, count: 12 }, cls: none },
      { page: 'home', device: 'desktop', lcp: { p75: 9000, count: 1 }, inp: none, cls: none },
    ] })
    const wrapper = await open()
    const text = wrapper.get('[data-test="speed"]').text()
    for (const part of ['Phone', '2.5 s', 'Samples: 40', 'Meets target', '250 ms', 'Above target']) expect(text).toContain(part)
    expect(text).not.toContain('9 s')
  })

  it('says so when there is no speed data', async () => {
    const wrapper = await open()
    expect(wrapper.get('[data-test="speed"]').text()).toContain('No speed data yet.')
  })

  it('keeps the lesson table when page speed cannot load', async () => {
    getAdmin.mockRejectedValueOnce(new Error('down'))
    const wrapper = await open([{ lesson_slug: 'intro', completion_count: 3 }])
    expect(wrapper.get('tbody').text()).toContain('intro')
    expect(wrapper.get('[data-test="speed"]').text()).toContain('Could not load page speed.')
  })
})
