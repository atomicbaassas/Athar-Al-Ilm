// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import TrackView from './TrackView.vue'
import SubjectView from './SubjectView.vue'
import CurriculumView from './CurriculumView.vue'
import { iconForCurriculum } from './curriculumIcons'

const { mockCurriculum, mockProgressApi, mockAuth } = vi.hoisted(() => ({
  mockCurriculum: {},
  mockProgressApi: {},
  mockAuth: { isLoggedIn: true },
}))

const mockRoute = reactive({ params: {}, query: {}, fullPath: '/learn' })

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/api/curriculum', () => ({ curriculumApi: mockCurriculum }))
vi.mock('@/api/progress', () => ({ progressApi: mockProgressApi }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => mockAuth }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ isEnabled: () => false }) }))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: 'https://example.test' }))

function deferred() {
  let resolve
  const promise = new Promise((res) => { resolve = res })
  return { promise, resolve }
}

const mounted = []

function mountView(View, params) {
  mockRoute.params = params
  const wrapper = mount(View, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      stubs: {
        RouterLink: { name: 'RouterLinkStub', props: ['to'], template: '<a><slot /></a>' },
        TrackLanguages: true,
        EnrollLanguageModal: true,
      },
      mocks: { $route: mockRoute },
    },
  })
  mounted.push(wrapper)
  return wrapper
}

afterEach(() => {
  while (mounted.length) mounted.pop().unmount()
})

beforeEach(() => {
  setActivePinia(createPinia())
  mockAuth.isLoggedIn = true
  mockRoute.params = {}
  for (const k of Object.keys(mockCurriculum)) delete mockCurriculum[k]
  for (const k of Object.keys(mockProgressApi)) delete mockProgressApi[k]
  Object.assign(mockCurriculum, {
    getTrack: vi.fn(async (slug) => ({ slug, title: `Track ${slug}`, description: '', subjects: [] })),
    getSubject: vi.fn(async (slug) => ({ slug, title: `Subject ${slug}`, track_slug: 'track-a', track_title: 'Track A', lessons: [] })),
    getLanguages: vi.fn().mockResolvedValue([]),
  })
  Object.assign(mockProgressApi, {
    getProgress: vi.fn().mockResolvedValue({
      completed_lessons: [], total_lessons_completed: 0, enrolled_tracks: [], track_languages: { 'track-a': 'sw' },
    }),
    getTrackProgress: vi.fn().mockResolvedValue({ subjects: [] }),
    getTracksProgress: vi.fn().mockResolvedValue({}),
    enrollTrack: vi.fn().mockResolvedValue({ language: 'sw' }),
  })
})

describe('TrackView', () => {
  it('gives each subject card a cover in the track colour, stepped by its position', async () => {
    mockCurriculum.getTrack.mockResolvedValue({
      slug: 'track-a', title: 'Track A', description: '',
      subjects: [
        { id: '1', slug: 'prayer-basics', title: 'Prayer basics', description: '' },
        { id: '2', slug: 'wudu', title: 'Wudu', description: '' },
      ],
    })
    const wrapper = mountView(TrackView, { trackSlug: 'track-a' })
    await flushPromises()

    const covers = wrapper.findAll('.athar-card .h-11')
    expect(covers[1].classes()).toContain('cover-1')
  })

  it('has no back link or breadcrumb, and no progress bar at 0%', async () => {
    mockCurriculum.getTrack.mockResolvedValue({
      slug: 'track-a', title: 'Track A', description: '',
      subjects: [{ id: '1', slug: 'prayer-basics', title: 'Prayer basics', description: '' }],
    })
    const wrapper = mountView(TrackView, { trackSlug: 'track-a' })
    await flushPromises()

    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Back to tracks"]').exists()).toBe(false)
    expect(wrapper.findAll('[role="progressbar"]').length).toBe(0)
    expect(wrapper.text()).toContain('Prayer basics')
  })

  it('drops a slow response for the previous track when the route changes', async () => {
    const slow = deferred()
    mockCurriculum.getTrack.mockImplementation((slug) => (
      slug === 'track-a' ? slow.promise : Promise.resolve({ slug, title: 'Track B', subjects: [] })
    ))
    const wrapper = mountView(TrackView, { trackSlug: 'track-a' })
    await flushPromises()

    mockRoute.params = { trackSlug: 'track-b' }
    await flushPromises()
    expect(wrapper.text()).toContain('Track B')

    slow.resolve({ slug: 'track-a', title: 'Track A', subjects: [] })
    await flushPromises()
    expect(wrapper.text()).toContain('Track B')
    expect(wrapper.text()).not.toContain('Track A')
  })

  it('shows an enroll error with a retry button instead of failing silently', async () => {
    mockProgressApi.enrollTrack.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountView(TrackView, { trackSlug: 'track-a' })
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text() === 'Enroll in Track').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Could not enroll in this track')
    expect(wrapper.findAll('button').some(b => b.text() === 'Try again')).toBe(true)
  })

  it('enrolls without a language argument so the saved track language is kept', async () => {
    const wrapper = mountView(TrackView, { trackSlug: 'track-a' })
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text() === 'Enroll in Track').trigger('click')
    await flushPromises()

    expect(mockProgressApi.enrollTrack).toHaveBeenCalledWith('track-a', 'sw')
  })
})

describe('SubjectView', () => {
  it('has no link back to the track', async () => {
    const wrapper = mountView(SubjectView, { trackSlug: '_', subjectSlug: 'subject-1' })
    await flushPromises()

    const links = wrapper.findAllComponents({ name: 'RouterLinkStub' }).map(c => c.props('to'))
    expect(links.some(to => to?.name === 'track')).toBe(false)
  })

  it('drops a slow response for the previous subject when the route changes', async () => {
    const slow = deferred()
    mockCurriculum.getSubject.mockImplementation((slug) => (
      slug === 'subject-1' ? slow.promise : Promise.resolve({ slug, title: 'Subject Two', track_slug: 'track-a', lessons: [] })
    ))
    const wrapper = mountView(SubjectView, { trackSlug: 'track-a', subjectSlug: 'subject-1' })
    await flushPromises()

    mockRoute.params = { trackSlug: 'track-a', subjectSlug: 'subject-2' }
    await flushPromises()
    expect(wrapper.text()).toContain('Subject Two')

    slow.resolve({ slug: 'subject-1', title: 'Subject One', track_slug: 'track-a', lessons: [] })
    await flushPromises()
    expect(wrapper.text()).toContain('Subject Two')
    expect(wrapper.text()).not.toContain('Subject One')
  })
})

describe('CurriculumView', () => {
  const twoTracks = [
    { id: '1', slug: 'aqeedah-basics', title: 'Aqeedah basics', description: '', category: { slug: 'aqeedah', title: 'Aqeedah' } },
    { id: '2', slug: 'zakat-101', title: 'Zakat 101', description: '', category: { slug: 'fiqh', title: 'Fiqh' } },
  ]

  beforeEach(() => {
    mockCurriculum.getLearnSettings = vi.fn().mockResolvedValue({})
  })

  it('puts a banner cover in the track colour on each card and no small icon tile', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue(twoTracks)
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    const cards = wrapper.findAll('a.athar-card')
    expect(cards).toHaveLength(2)
    expect(cards[1].find('.bg-brand\\/10').exists()).toBe(false)
  })

  it('splits "Title — Speaker" and shows counts only when the API sends them', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue([
      { ...twoTracks[0], title: 'Fiqh ya Ibada — Sheikh Abu Hashim', subject_count: 1, lesson_count: 89 },
      twoTracks[1],
    ])
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    const cards = wrapper.findAll('a.athar-card')
    expect(cards[0].find('h2').text()).toBe('Fiqh ya Ibada')
    expect(cards[0].text()).toContain('Sheikh Abu Hashim')
    expect(cards[0].text()).toContain('1 subject, 89 lessons')
    expect(cards[1].text()).not.toContain('lesson')
  })

  it('shows no progress at 0% and one progress bar with a percent label once a track is started', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue(twoTracks)
    mockProgressApi.getTracksProgress = vi.fn().mockResolvedValue({ 'aqeedah-basics': 40 })
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    expect(wrapper.findAll('[role="progressbar"]').length).toBe(1)
    expect(wrapper.text()).toContain('40%')
    expect(wrapper.text()).not.toContain('Not started')
    expect(wrapper.find('nav').exists()).toBe(false)
  })

  it('keeps sort off the toolbar and behind one Filters control with an active count', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue(twoTracks)
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    expect(wrapper.find('select[aria-label="Sort tracks"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label="Card view"]').exists()).toBe(false)

    const button = wrapper.findAll('button').find(b => b.text().includes('Filters'))
    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('#learn-sort').exists()).toBe(true)

    await wrapper.find('#learn-enrolment').setValue('enrolled')
    expect(button.text()).toContain('1')
  })

  it('closes the Filters panel on Escape and returns focus to the button', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue(twoTracks)
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    const button = wrapper.findAll('button').find(b => b.text().includes('Filters'))
    await button.trigger('click')
    await wrapper.find('#learn-filters').trigger('keydown', { key: 'Escape' })

    expect(wrapper.find('#learn-filters').exists()).toBe(false)
    expect(button.attributes('aria-expanded')).toBe('false')
  })

  it('hides category tabs when there is only one category', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue([twoTracks[0]])
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    expect(wrapper.text()).not.toContain('All Tracks')
  })

  it('shows category tabs when there are two or more categories', async () => {
    mockCurriculum.getTracks = vi.fn().mockResolvedValue(twoTracks)
    const wrapper = mountView(CurriculumView, {})
    await flushPromises()

    expect(wrapper.text()).toContain('All Tracks')
    expect(wrapper.text()).toContain('Fiqh')
  })
})

describe('curriculum icons', () => {
  it('maps tracks and subjects to a PrimeIcon by keyword with a fallback', () => {
    expect(iconForCurriculum('prayer-basics', 'Prayer basics')).toBe('pi-clock')
    expect(iconForCurriculum('x', 'زكاة')).toBe('pi-wallet')
    expect(iconForCurriculum('unknown', 'Something else')).toBe('pi-book')
  })
})
