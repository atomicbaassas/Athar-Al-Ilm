// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createPinia, setActivePinia } from 'pinia'
import en from '@/i18n/en.json'
import { usePlayerStore } from '@/stores/player'
import { coverColor } from '@/utils/coverColor'

const rgb = (c) => {
  const el = document.createElement('div')
  el.style.backgroundColor = c
  return el.style.backgroundColor
}
import SubjectView from './SubjectView.vue'

const { mockCurriculum, mockProgressApi, mockAuth } = vi.hoisted(() => ({
  mockCurriculum: {},
  mockProgressApi: {},
  mockAuth: { isLoggedIn: true },
}))

const mockRoute = reactive({ params: {}, query: {}, fullPath: '/learn/track-a/subject-1' })

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/api/curriculum', () => ({ curriculumApi: mockCurriculum }))
vi.mock('@/api/progress', () => ({ progressApi: mockProgressApi }))
vi.mock('@/stores/auth', () => ({ useAuthStore: () => mockAuth }))
vi.mock('@/stores/features', () => ({ useFeaturesStore: () => ({ isEnabled: () => false }) }))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: 'https://example.test' }))

const AUDIO = { url: 'https://cdn.example.test/one.mp3', speaker: 'Shaykh A', caption: 'One' }

function subject(access, lessons) {
  return {
    slug: 'subject-1',
    title: 'Subject One',
    description: '',
    track_slug: 'track-a',
    track_title: 'Track A',
    audio_access: access,
    lessons,
  }
}

const withAudio = [
  { id: '1', slug: 'lesson-1', title: 'Lesson One', summary: '', estimated_minutes: 5, audio: AUDIO },
  { id: '2', slug: 'lesson-2', title: 'Lesson Two', summary: '', estimated_minutes: 5, audio: { url: 'https://cdn.example.test/two.mp3', speaker: 'Shaykh A', caption: 'Two' } },
]

const mounted = []

function mountView() {
  const wrapper = mount(SubjectView, {
    global: {
      plugins: [
        createI18n({ legacy: false, locale: 'en', messages: { en } }),
      ],
      stubs: {
        RouterLink: { name: 'RouterLinkStub', props: ['to'], template: '<a><slot /></a>' },
      },
    },
  })
  mounted.push(wrapper)
  return wrapper
}

function buttonWith(wrapper, label) {
  return wrapper.findAll('button').find(b => b.attributes('aria-label') === label || b.text() === label)
}

beforeEach(() => {
  setActivePinia(createPinia())
  mockAuth.isLoggedIn = true
  mockRoute.params = { trackSlug: 'track-a', subjectSlug: 'subject-1' }
  mockRoute.fullPath = '/learn/track-a/subject-1'
  for (const k of Object.keys(mockCurriculum)) delete mockCurriculum[k]
  for (const k of Object.keys(mockProgressApi)) delete mockProgressApi[k]
  Object.assign(mockProgressApi, {
    getProgress: vi.fn().mockResolvedValue({
      completed_lessons: [], total_lessons_completed: 0, enrolled_tracks: ['track-a'], track_languages: {},
    }),
    enrollTrack: vi.fn().mockResolvedValue({ language: '' }),
  })
  Object.assign(mockCurriculum, {
    getSubject: vi.fn().mockResolvedValue(subject('ok', withAudio)),
  })
})

afterEach(() => {
  while (mounted.length) mounted.pop().unmount()
})

describe('SubjectView listen controls', () => {
  it('shows one primary action (play all) and one play button per lesson with audio when enrolled', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(buttonWith(wrapper, 'Play all')).toBeDefined()
    expect(buttonWith(wrapper, 'Resume')).toBeUndefined()
    expect(buttonWith(wrapper, 'Play Lesson One')).toBeDefined()
    expect(buttonWith(wrapper, 'Play Lesson Two')).toBeDefined()
  })

  it('swaps play all for resume when there is saved progress', async () => {
    mockProgressApi.getProgress.mockResolvedValue({
      completed_lessons: ['lesson-1'], total_lessons_completed: 1, enrolled_tracks: ['track-a'], track_languages: {},
    })
    const wrapper = mountView()
    await flushPromises()

    expect(buttonWith(wrapper, 'Resume')).toBeDefined()
    expect(buttonWith(wrapper, 'Play all')).toBeUndefined()
  })

  it('keeps each row play button outside any link (no nested interactive elements)', async () => {
    const wrapper = mountView()
    await flushPromises()

    const rowButton = buttonWith(wrapper, 'Play Lesson One')
    expect(rowButton.element.closest('a')).toBeNull()
  })

  it('plays the subject queue from the row, then the top buttons use the same queue', async () => {
    const wrapper = mountView()
    await flushPromises()
    const player = usePlayerStore()
    const spy = vi.spyOn(player, 'playQueue').mockImplementation(() => {})

    await buttonWith(wrapper, 'Play Lesson Two').trigger('click')
    expect(spy).toHaveBeenLastCalledWith([
      expect.objectContaining({ slug: 'lesson-1', url: AUDIO.url, trackSlug: 'track-a', subjectSlug: 'subject-1' }),
      expect.objectContaining({ slug: 'lesson-2' }),
    ], 1)

    await buttonWith(wrapper, 'Play all').trigger('click')
    expect(spy).toHaveBeenLastCalledWith(expect.any(Array), 0)
  })

  it('prompts a signed-out visitor to sign in with a redirect back here, and shows no audio', async () => {
    mockAuth.isLoggedIn = false
    mockCurriculum.getSubject.mockResolvedValue(subject('login', [
      { id: '1', slug: 'lesson-1', title: 'Lesson One', summary: '', estimated_minutes: 5, audio: null },
    ]))
    const wrapper = mountView()
    await flushPromises()

    const link = wrapper.findAll('a').find(a => a.text() === 'Sign in to listen')
    expect(link.exists()).toBe(true)
    expect(link.element.textContent).toContain('Sign in to listen')
    expect(wrapper.findAll('button').some(b => (b.attributes('aria-label') || '').startsWith('Play'))).toBe(false)
  })

  it('offers to enrol a signed-in learner who is not enrolled, then reloads the subject with audio', async () => {
    mockCurriculum.getSubject
      .mockResolvedValueOnce(subject('enroll', [
        { id: '1', slug: 'lesson-1', title: 'Lesson One', summary: '', estimated_minutes: 5, audio: null },
      ]))
      .mockResolvedValueOnce(subject('ok', withAudio))
    const wrapper = mountView()
    await flushPromises()

    await buttonWith(wrapper, 'Enroll to listen').trigger('click')
    await flushPromises()

    expect(mockProgressApi.enrollTrack).toHaveBeenCalledWith('track-a', '')
    expect(buttonWith(wrapper, 'Play all')).toBeDefined()
  })

  it('has no breadcrumb and no back link to the track', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.findAllComponents({ name: 'RouterLinkStub' }).some(c => c.attributes('aria-label') === 'Back to track')).toBe(false)
    expect(wrapper.findAll('a').some(a => a.text() === 'Back to track')).toBe(false)
  })

  it('says the speaker once, in the header, and drops the shared summary line', async () => {
    mockCurriculum.getSubject.mockResolvedValue(subject('ok', [
      { ...withAudio[0], summary: 'Muhadhara wa Kiswahili — Shaykh A.' },
      { ...withAudio[1], summary: 'Muhadhara wa Kiswahili — Shaykh A.' },
    ]))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text().split('Shaykh A')).toHaveLength(2)
    expect(wrapper.text()).not.toContain('Muhadhara wa Kiswahili')
    expect(wrapper.text()).toContain('Lesson One')
  })

  it('marks a finished lesson with a check and no status words', async () => {
    mockProgressApi.getProgress.mockResolvedValue({
      completed_lessons: ['lesson-2'], total_lessons_completed: 1, enrolled_tracks: ['track-a'], track_languages: {},
    })
    const wrapper = mountView()
    await flushPromises()

    const row = wrapper.findAll('.divide-y > div').find(el => el.text().includes('Lesson Two'))
    expect(row.find('.lucide-check').exists()).toBe(true)
    expect(row.find('.h-11').text()).toBe('')
    expect(row.text()).not.toContain('Completed')
    expect(wrapper.text()).toContain('1 of 2 lessons')
  })

  it('covers each lesson row in the subject colour at the lesson position, with the number as label', async () => {
    mockCurriculum.getSubject = vi.fn().mockResolvedValue(subject('ok', withAudio.map((l, i) => ({ ...l, order: i + 2 }))))
    const wrapper = mountView()
    await flushPromises()

    const rows = wrapper.findAll('.divide-y > div')
    const thumb = rows[1].find('.h-11')
    expect(thumb.element.style.backgroundColor).toBe(rgb(coverColor('subject-1', 2)))
    expect(thumb.text()).toBe('2')
    expect(rows[1].find('p.font-medium').classes()).not.toContain('line-clamp-2')
  })
})
