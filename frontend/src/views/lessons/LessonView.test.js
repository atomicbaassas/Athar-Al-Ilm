// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import LessonView from './LessonView.vue'
import { lessonCoverStep } from './lessonCover'
import { coverColor } from '@/utils/coverColor'

const rgb = (c) => {
  const el = document.createElement('div')
  el.style.backgroundColor = c
  return el.style.backgroundColor
}

const { mockCurriculum, mockProgressApi, mockAuth } = vi.hoisted(() => ({
  mockCurriculum: {},
  mockProgressApi: {},
  mockAuth: { isLoggedIn: true, user: null, token: 'x' },
}))

const mockRoute = reactive({ params: {}, query: {}, fullPath: '/lesson/x' })

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/api/curriculum', () => ({ curriculumApi: mockCurriculum }))
vi.mock('@/api/progress', () => ({ progressApi: mockProgressApi }))
vi.mock('@/api/feedback', () => ({ feedbackApi: { mySubmission: vi.fn().mockResolvedValue({ submitted: false }) } }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => mockAuth }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ isEnabled: () => false }) }))
vi.mock('@/stores/badges', () => ({ useBadgesStore: () => ({ queue: [], fetchUnseen: vi.fn(), fetchEarned: vi.fn() }) }))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: 'https://example.test' }))
vi.mock('@/components/FeedbackForm.vue', () => ({ default: { render: () => null } }))

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

function lessonPayload(slug, overrides = {}) {
  return {
    slug,
    title: `Title ${slug}`,
    subject_slug: 'subject-1',
    subject_title: 'Subject 1',
    track_slug: 'track-1',
    track_title: 'Track 1',
    summary: '',
    content_blocks: [
      {
        order: 1,
        type: 'quiz',
        body: { question: 'Q?', options: ['A1', 'B1', 'C1'], explanation: 'Because.' },
      },
    ],
    needs_enrollment: false,
    is_truncated: false,
    prev_lesson: null,
    next_lesson: { slug: `${slug}-next`, title: 'Next', subject_slug: 'subject-1' },
    ...overrides,
  }
}

const mounted = []

function mountLesson(slug = 'lesson-a') {
  mockRoute.params = { lessonSlug: slug }
  const wrapper = mount(LessonView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      stubs: { RouterLink: { name: 'RouterLinkStub', props: ['to'], template: '<a><slot /></a>' } },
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
    getLesson: vi.fn(async (slug) => lessonPayload(slug)),
    getTrack: vi.fn().mockResolvedValue({ slug: 'track-1', subjects: [] }),
  })
  Object.assign(mockProgressApi, {
    getProgress: vi.fn().mockResolvedValue({
      completed_lessons: [],
      total_lessons_completed: 0,
      enrolled_tracks: ['track-1'],
      track_languages: {},
    }),
    getQuizAnswers: vi.fn().mockResolvedValue([]),
    saveQuizAnswer: vi.fn().mockResolvedValue({ saved: true, is_correct: true, correct_index: 0 }),
    markComplete: vi.fn().mockResolvedValue({}),
    uncompleteLesson: vi.fn().mockResolvedValue({ lesson_slug: 'lesson-a', completed: false }),
    enrollTrack: vi.fn().mockResolvedValue({ language: '' }),
  })
})

describe('LessonView next/prev', () => {
  it('drops a slow response for the previous lesson when the route changes', async () => {
    const slow = deferred()
    mockCurriculum.getLesson.mockImplementation((slug) => (
      slug === 'lesson-a' ? slow.promise : Promise.resolve(lessonPayload(slug, { title: 'Second lesson' }))
    ))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    mockRoute.params = { lessonSlug: 'lesson-b' }
    await flushPromises()
    expect(wrapper.text()).toContain('Second lesson')

    slow.resolve(lessonPayload('lesson-a', { title: 'First lesson' }))
    await flushPromises()

    expect(wrapper.text()).toContain('Second lesson')
    expect(wrapper.text()).not.toContain('First lesson')
  })

  it('clears the lesson and shows a skeleton while the next lesson loads', async () => {
    const wrapper = mountLesson('lesson-a')
    await flushPromises()
    expect(wrapper.text()).toContain('Title lesson-a')

    const pending = deferred()
    mockCurriculum.getLesson.mockReturnValueOnce(pending.promise)
    mockRoute.params = { lessonSlug: 'lesson-c' }
    await flushPromises()

    expect(wrapper.text()).not.toContain('Title lesson-a')
    expect(wrapper.find('.animate-pulse').exists()).toBe(true)

    pending.resolve(lessonPayload('lesson-c'))
    await flushPromises()
    expect(wrapper.text()).toContain('Title lesson-c')
    expect(wrapper.find('.animate-pulse').exists()).toBe(false)
  })

  it('keeps the chosen language when moving to the next lesson', async () => {
    const wrapper = mountLesson('lesson-a')
    await flushPromises()
    mockProgressApi.getProgress.mockResolvedValue({
      completed_lessons: [], total_lessons_completed: 0, enrolled_tracks: ['track-1'], track_languages: { 'track-1': 'sw' },
    })
    mockRoute.params = { lessonSlug: 'lesson-d' }
    await flushPromises()

    expect(mockCurriculum.getLesson).toHaveBeenLastCalledWith('lesson-d', '')
    expect(wrapper.text()).toContain('Title lesson-d')
  })
})

describe('LessonView quiz', () => {
  it('shows right or wrong from the server response after answering', async () => {
    mockProgressApi.saveQuizAnswer.mockResolvedValueOnce({ saved: true, is_correct: false, correct_index: 2 })
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text().includes('A1')).trigger('click')
    await flushPromises()

    expect(mockProgressApi.saveQuizAnswer).toHaveBeenCalledWith('lesson-a', { block_order: 1, selected_index: 0 })
    expect(wrapper.find('[role="status"]').text()).toContain('Not quite')
  })

  it('restores saved answers on reload without another click', async () => {
    mockProgressApi.getQuizAnswers.mockResolvedValueOnce([
      { block_order: 1, selected_index: 1, is_correct: true, correct_index: 1 },
    ])
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(mockProgressApi.getQuizAnswers).toHaveBeenCalledWith('lesson-a')
    expect(wrapper.find('[role="status"]').text()).toContain('Correct')
    expect(wrapper.findAll('button').find(b => b.text().includes('B1')).attributes('aria-pressed')).toBe('true')
  })

  it('does not carry quiz state from one lesson into the next', async () => {
    mockProgressApi.getQuizAnswers.mockResolvedValueOnce([
      { block_order: 1, selected_index: 1, is_correct: true, correct_index: 1 },
    ])
    const wrapper = mountLesson('lesson-a')
    await flushPromises()
    expect(wrapper.find('[role="status"]').text()).toContain('Correct')

    mockProgressApi.getQuizAnswers.mockResolvedValueOnce([])
    mockRoute.params = { lessonSlug: 'lesson-e' }
    await flushPromises()

    expect(wrapper.find('[role="status"]').text()).toBe('')
  })

  it('shows a save error when the answer does not reach the server', async () => {
    mockProgressApi.saveQuizAnswer.mockRejectedValueOnce(new Error('network'))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text().includes('A1')).trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="status"]').text()).toContain('Could not save your answer')
  })
})

describe('LessonView enroll, complete and undo', () => {
  it('shows an enroll error with a retry button', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', { needs_enrollment: true, content_blocks: [] }))
    mockProgressApi.enrollTrack.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text().includes('Enroll in Track')).trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Could not enroll in this track')
    expect(wrapper.findAll('button').some(b => b.text() === 'Try again')).toBe(true)
  })

  it('shows a mark-complete error with a retry button', async () => {
    mockProgressApi.markComplete.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text() === 'Mark as Complete').trigger('click')
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Could not mark this lesson as complete.')
    expect(wrapper.findAll('button').some(b => b.text() === 'Try again')).toBe(true)
  })

  it('lets the learner undo a completed lesson', async () => {
    mockProgressApi.getProgress.mockResolvedValue({
      completed_lessons: ['lesson-a'], total_lessons_completed: 1, enrolled_tracks: ['track-1'], track_languages: {},
    })
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    await wrapper.findAll('button').find(b => b.text() === 'Mark as not complete').trigger('click')
    await flushPromises()

    expect(mockProgressApi.uncompleteLesson).toHaveBeenCalledWith('lesson-a')
  })
})

describe('LessonView end of subject', () => {
  it('offers the next subject, the track page and the dashboard', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', { next_lesson: null }))
    mockCurriculum.getTrack.mockResolvedValue({
      slug: 'track-1',
      subjects: [{ slug: 'subject-1', title: 'Subject 1' }, { slug: 'subject-2', title: 'Subject Two' }],
    })
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(mockCurriculum.getTrack).toHaveBeenCalledWith('track-1')
    expect(wrapper.text()).toContain('Next subject: Subject Two')
    expect(wrapper.text()).not.toContain('Back to track')
    expect(wrapper.text()).toContain('Go to dashboard')
  })

  it('omits the next subject link on the last subject of the track', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', { next_lesson: null }))
    mockCurriculum.getTrack.mockResolvedValue({ slug: 'track-1', subjects: [{ slug: 'subject-1', title: 'Subject 1' }] })
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Back to track')
    expect(wrapper.text()).not.toContain('Next subject:')
  })
})

describe('LessonView cover matches its subject row', () => {
  it('uses the subject colour at the lesson position from the payload order', async () => {
    mockCurriculum.getLesson.mockResolvedValueOnce(lessonPayload('lesson-b', { order: 3 }))
    const wrapper = mountLesson('lesson-b')
    await flushPromises()

    const banner = wrapper.find('.h-24 > div')
    expect(banner.element.style.backgroundColor).toBe(rgb(coverColor('subject-1', lessonCoverStep({ order: 3 }))))
    expect(lessonCoverStep({ order: 3 })).toBe(2)
  })
})

describe('LessonView has no back control', () => {
  it('shows no back arrow to the subject', async () => {
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.find('.lucide-arrow-left').exists()).toBe(false)
    expect(wrapper.findAllComponents({ name: 'RouterLinkStub' }).some(c => c.attributes('aria-label') === 'Back to subject')).toBe(false)
  })
})

describe('LessonView says the speaker once', () => {
  const AUDIO = {
    order: 2,
    type: 'audio',
    body: { url: 'https://cdn.example.test/one.mp3', speaker: 'Sheikh Abu Hashim', caption: 'Lecture one' },
  }

  it('hides a short summary that only names the audio speaker', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', {
      summary: 'Muhadhara wa Kiswahili — Sheikh Abu Hashim.',
      content_blocks: [AUDIO],
    }))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.text()).toContain('Title lesson-a')
    expect(wrapper.text()).not.toContain('Muhadhara wa Kiswahili')
  })

  it('keeps a longer summary that also mentions the speaker', async () => {
    const summary = 'A full course of lectures on the etiquettes of prayer, prepared with care, and recorded by Sheikh Abu Hashim for listeners across the region.'
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', {
      summary,
      content_blocks: [AUDIO],
    }))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.text()).toContain(summary)
  })

  it('hides the summary and the placeholder line on an anonymous lesson, where the line names the speaker', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', {
      summary: 'Muhadhara wa Kiswahili — Sheikh Abu Hashim.',
      content_blocks: [{ order: 1, type: 'text', body: { text: 'Sikiliza somo la Title lesson-a. Mhutubu: Sheikh Abu Hashim.' } }],
    }))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Muhadhara wa Kiswahili')
    expect(wrapper.text()).not.toContain('Sikiliza somo la')
  })

  it('keeps a short summary when no audio block names the same speaker', async () => {
    mockCurriculum.getLesson.mockResolvedValue(lessonPayload('lesson-a', {
      summary: 'Muhadhara wa Kiswahili — Sheikh Abu Hashim.',
      content_blocks: [],
    }))
    const wrapper = mountLesson('lesson-a')
    await flushPromises()

    expect(wrapper.text()).toContain('Muhadhara wa Kiswahili')
  })
})
