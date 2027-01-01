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
})
