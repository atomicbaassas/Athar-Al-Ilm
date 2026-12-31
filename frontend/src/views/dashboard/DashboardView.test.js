// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import DashboardView from './DashboardView.vue'
import { coverIndex } from '@/utils/coverColor'

const { mockProgressApi } = vi.hoisted(() => ({ mockProgressApi: {} }))

vi.mock('@/api/progress', () => ({ progressApi: mockProgressApi }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ user: { full_name: 'Amina' } }) }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ isEnabled: () => false }) }))
vi.mock('@/stores/badges', () => ({ useBadgesStore: () => ({ earned: [], fetchEarned: () => {} }) }))

const mounted = []

function mountView() {
  const wrapper = mount(DashboardView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      stubs: {
        RouterLink: { name: 'RouterLinkStub', props: ['to'], template: '<a><slot /></a>' },
        ResumeCard: true,
      },
    },
  })
  mounted.push(wrapper)
  return wrapper
}

function progressPayload(overrides = {}) {
  return {
    completed_lessons: [],
    total_lessons_completed: 0,
    enrolled_tracks: [],
    track_languages: {},
    current_streak_days: 0,
    longest_streak_days: 0,
    last_activity: null,
    continue_learning: null,
    ...overrides,
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  for (const k of Object.keys(mockProgressApi)) delete mockProgressApi[k]
})

afterEach(() => {
  while (mounted.length) mounted.pop().unmount()
})

describe('DashboardView', () => {
  it('shows a friendly empty state when the learner has no enrollment', async () => {
    mockProgressApi.getProgress = vi.fn().mockResolvedValue(progressPayload())
    mockProgressApi.getTrackProgress = vi.fn()
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain(en.dashboard.emptyTitle)
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false)
    expect(mockProgressApi.getTrackProgress).not.toHaveBeenCalled()
  })

  it('renders a track with a visible tiny-share progress bar', async () => {
    mockProgressApi.getProgress = vi.fn().mockResolvedValue(progressPayload({
      enrolled_tracks: ['fiqh'],
      total_lessons_completed: 1,
    }))
    mockProgressApi.getTrackProgress = vi.fn().mockResolvedValue({
      track_slug: 'fiqh',
      track_title: 'Fiqh',
      total_lessons: 89,
      completed_lessons: 1,
      percent: 1,
      subjects: [{
        subject_slug: 'taharah', subject_title: 'Taharah',
        total_lessons: 89, completed_lessons: 1, percent: 1,
      }],
    })
    const wrapper = mountView()
    await flushPromises()

    const bars = wrapper.findAll('[role="progressbar"]')
    expect(bars).toHaveLength(1)
    expect(bars[0].attributes('aria-valuenow')).toBe('1')
    expect(wrapper.text()).toContain('Fiqh')
    expect(wrapper.text()).toContain('1 of 89 lessons')
    expect(wrapper.text()).not.toContain('Taharah')
  })

  it('offers one continue block with a single primary button for the next lesson', async () => {
    mockProgressApi.getProgress = vi.fn().mockResolvedValue(progressPayload({
      enrolled_tracks: ['fiqh'],
      continue_learning: {
        lesson_slug: 'lesson-2', lesson_title: 'Water', subject_title: 'Taharah',
      },
    }))
    mockProgressApi.getTrackProgress = vi.fn().mockResolvedValue({
      track_slug: 'fiqh', track_title: 'Fiqh', total_lessons: 4, completed_lessons: 1, percent: 25, subjects: [],
    })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('Water')
    expect(wrapper.findAll('.athar-btn-primary')).toHaveLength(1)
  })

  it('gives each track row the same cover colour as its track', async () => {
    mockProgressApi.getProgress = vi.fn().mockResolvedValue(progressPayload({ enrolled_tracks: ['fiqh'] }))
    mockProgressApi.getTrackProgress = vi.fn().mockResolvedValue({
      track_slug: 'fiqh', track_title: 'Fiqh', total_lessons: 4, completed_lessons: 0, percent: 0, subjects: [],
    })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('.h-11').classes()).toContain(`cover-${coverIndex('fiqh')}`)
  })

  it('shows an error instead of an endless skeleton when a track fails to load', async () => {
    mockProgressApi.getProgress = vi.fn().mockResolvedValue(progressPayload({
      enrolled_tracks: ['broken'],
    }))
    mockProgressApi.getTrackProgress = vi.fn().mockRejectedValue(new Error('boom'))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain(en.dashboard.trackProgressError)
    expect(wrapper.find('[aria-busy="true"]').exists()).toBe(false)
  })
})
