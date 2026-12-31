// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import DashboardView from './DashboardView.vue'

const { api } = vi.hoisted(() => ({ api: {} }))

vi.mock('@/api/progress', () => ({ progressApi: { getProgress: () => api.progress(), getTrackProgress: slug => api.track(slug) } }))
vi.mock('@/api/curriculum', () => ({ curriculumApi: { getTracks: () => api.tracks(), getSubject: () => api.subject() } }))
vi.mock('@/api/memorise', () => ({ memoriseApi: { overview: () => api.memorise() } }))
vi.mock('@/api/savedHadith', () => ({ savedHadithApi: { list: () => api.saved() } }))
vi.mock('@/api/quran', () => ({ quranApi: { getInfo: () => api.quran() } }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => ({ user: { full_name: 'Amina' }, can: () => false, hasAdminAccess: false }) }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ isEnabled: () => false }) }))
vi.mock('@/stores/badges', () => ({ useBadgesStore: () => ({ earned: [], fetchEarned: () => {} }) }))
vi.mock('@/components/common/LanguageSelect.vue', () => ({ default: { template: '<select />' } }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: () => {} }) }))

const mounted = []
let account = 0

async function mountView() {
  const wrapper = mount(DashboardView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      directives: { dock: {} },
      stubs: { RouterLink: { template: '<a><slot /></a>' }, DashboardMenu: true, BrandLockup: true, ThemeToggle: true },
    },
  })
  mounted.push(wrapper)
  await flushPromises()
  return wrapper
}

const progressPayload = (overrides = {}) => ({
  total_lessons_completed: 0,
  enrolled_tracks: [],
  current_streak_days: 0,
  week: [0, 0, 0, 0, 0, 0, 0],
  quran_position: null,
  continue_learning: null,
  ...overrides,
})

const trackPayload = done => ({
  track_title: 'Fiqh ya Ibada',
  total_lessons: 4,
  completed_lessons: done,
  subjects: [{ subject_slug: 'taharah', subject_title: 'Taharah', total_lessons: 4, completed_lessons: done }],
})

beforeEach(() => {
  setActivePinia(createPinia())
  const data = new Map()
  vi.stubGlobal('localStorage', { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) })
  data.set('access_token', `x.${btoa(JSON.stringify({ user_id: ++account }))}.x`)
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
  api.progress = vi.fn().mockResolvedValue(progressPayload())
  api.track = vi.fn().mockResolvedValue(trackPayload(0))
  api.tracks = vi.fn().mockResolvedValue([{ slug: 'fiqh' }, { slug: 'other' }])
  api.subject = vi.fn().mockResolvedValue({ title: 'Taharah', lessons: [{ slug: 'water', title: 'Water' }] })
  api.memorise = vi.fn().mockResolvedValue({ surahs: [] })
  api.saved = vi.fn().mockResolvedValue([])
  api.quran = vi.fn().mockResolvedValue({ chapters: [] })
})

afterEach(() => {
  while (mounted.length) mounted.pop().unmount()
  vi.unstubAllGlobals()
})

describe('DashboardView', () => {
  it('shows a new learner empty arches and one button to start the first lesson', async () => {
    const wrapper = await mountView()

    expect(api.track).toHaveBeenCalledWith('fiqh')
    expect(wrapper.text()).toContain('0%')
    expect(wrapper.text()).toContain('Water')
    const main = wrapper.findAll('.athar-btn-main')
    expect(main).toHaveLength(1)
    expect(main[0].text()).toBe(en.dashboard.startFirst)
  })

  it('marks a finished subject', async () => {
    api.progress.mockResolvedValue(progressPayload({ enrolled_tracks: ['fiqh'], total_lessons_completed: 4 }))
    api.track.mockResolvedValue(trackPayload(4))
    const wrapper = await mountView()

    expect(wrapper.find('.tick').exists()).toBe(true)
    expect(wrapper.find('.glow').exists()).toBe(true)
    expect(wrapper.text()).toContain('100%')
    expect(wrapper.text()).toContain('All 4 heard')
  })

  it('keeps the other panels when one request fails', async () => {
    api.saved.mockRejectedValue(new Error('boom'))
    api.memorise.mockResolvedValue({ surahs: [{ surah: 78, total: 40, memorised: 28, next_ayah: 29 }] })
    const wrapper = await mountView()

    expect(wrapper.findAll('[role="alert"]')).toHaveLength(1)
    expect(wrapper.text()).toContain('28 of 40 ayat')
    expect(wrapper.text()).toContain('Taharah')
  })

  it('shows an error, not an endless loader, when a track fails', async () => {
    api.progress.mockResolvedValue(progressPayload({ enrolled_tracks: ['broken'] }))
    api.track.mockRejectedValue(new Error('boom'))
    const wrapper = await mountView()

    expect(wrapper.text()).toContain(en.dashboard.trackProgressError)
  })

  it('invites gently when there are no days in a row', async () => {
    const wrapper = await mountView()

    expect(wrapper.text()).toContain(en.dashboard.streakInvite)
    expect(wrapper.text()).toContain(en.dashboard.weekQuiet)
    expect(wrapper.text()).not.toMatch(/missed|lost|broke|0 days/i)
  })
})
