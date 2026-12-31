// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { config, mount, flushPromises } from '@vue/test-utils'
import TrackEditorView from './TrackEditorView.vue'
import SubjectEditorView from './SubjectEditorView.vue'
import AdminBookEditorView from './AdminBookEditorView.vue'
import LessonEditorView from './LessonEditorView.vue'
import { i18n } from '@/i18n'
import '@/i18n/admin'

// The i18n module reads localStorage on import.
vi.hoisted(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }))
config.global.plugins = [i18n]

const { mockRouter, mockAdmin, mockCurriculum } = vi.hoisted(() => ({
  mockRouter: { replace: vi.fn() },
  mockAdmin: {},
  mockCurriculum: {},
}))

const mockRoute = reactive({ params: {}, query: {} })
mockRouter.replace.mockImplementation(loc => {
  mockRoute.params = { ...loc.params }
})

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
  onBeforeRouteLeave: () => {},
}))
vi.mock('@/api/admin', () => ({ adminApi: mockAdmin }))
vi.mock('@/api/curriculum', () => ({ curriculumApi: mockCurriculum }))
vi.mock('@/stores/features', () => ({
  useFeaturesStore: () => ({ isEnabled: () => false }),
}))
vi.mock('@/components/blocks/BlockEditor.vue', () => ({
  default: { name: 'BlockEditor', render: () => null },
}))

const stubs = { RouterLink: true }
const notFound = Object.assign(new Error('nf'), { response: { status: 404 } })
const serverError = Object.assign(new Error('boom'), { response: { status: 500 } })

function resetApi(overrides) {
  for (const k of Object.keys(mockAdmin)) delete mockAdmin[k]
  for (const k of Object.keys(mockCurriculum)) delete mockCurriculum[k]
  Object.assign(mockAdmin, {
    listTracks: vi.fn().mockResolvedValue([]),
    listSubjects: vi.fn().mockResolvedValue([]),
    listCategories: vi.fn().mockResolvedValue([]),
    ...overrides,
  })
  mockCurriculum.getLanguages = vi.fn().mockResolvedValue([])
}

// The header Save button is the only button whose text starts with "Save" or "Create" or "Add".
function headerSave(wrapper) {
  return wrapper.findAll('button').find(b => /^(Save|Create|Add)/.test(b.text()))
}

function mountView(View, slug, param = 'slug') {
  mockRoute.params = slug ? { [param]: slug } : {}
  return mount(View, { global: { stubs } })
}

beforeEach(() => {
  mockRouter.replace.mockClear()
  mockRoute.params = {}
  mockRoute.query = {}
})

describe('TrackEditorView', () => {
  it('shows an error instead of the form when the track fails to load', async () => {
    resetApi({ getTrack: vi.fn().mockRejectedValue(serverError) })
    const wrapper = mountView(TrackEditorView, 'old-slug')
    await flushPromises()

    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text()).toContain('Could not load this track')
    expect(headerSave(wrapper).attributes('disabled')).toBeDefined()
  })

  it('does not send a save when the track failed to load', async () => {
    resetApi({
      getTrack: vi.fn().mockRejectedValue(serverError),
      updateTrack: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(TrackEditorView, 'old-slug')
    await flushPromises()

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateTrack).not.toHaveBeenCalled()
  })

  it('shows a not-found message when the track does not exist', async () => {
    resetApi({ getTrack: vi.fn().mockRejectedValue(notFound) })
    const wrapper = mountView(TrackEditorView, 'old-slug')
    await flushPromises()

    expect(wrapper.text()).toContain('Track not found.')
  })

  it('saves to the new slug after a rename', async () => {
    resetApi({
      getTrack: vi.fn().mockResolvedValue({ slug: 'old-slug', title: 'T', audience: 'selected', allowed_user_ids: [] }),
      updateTrack: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(TrackEditorView, 'old-slug')
    await flushPromises()

    wrapper.find('input.font-mono').setValue('new-slug')
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateTrack).toHaveBeenLastCalledWith('old-slug', expect.objectContaining({ slug: 'new-slug' }))
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'admin-track-edit', params: { slug: 'new-slug' } })

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateTrack).toHaveBeenLastCalledWith('new-slug', expect.objectContaining({ slug: 'new-slug' }))
  })

  it('saves to the created slug after creating a track', async () => {
    resetApi({
      createTrack: vi.fn().mockResolvedValue({ slug: 'made-slug' }),
      updateTrack: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(TrackEditorView, null)
    await flushPromises()

    wrapper.find('input[placeholder="e.g. Foundations of Islam"]').setValue('My track')
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.createTrack).toHaveBeenCalledTimes(1)
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'admin-track-edit', params: { slug: 'made-slug' } })

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateTrack).toHaveBeenCalledWith('made-slug', expect.anything())
    expect(mockAdmin.createTrack).toHaveBeenCalledTimes(1)
  })
})

describe('SubjectEditorView', () => {
  it('shows an error instead of the form when the subject fails to load', async () => {
    resetApi({
      getSubject: vi.fn().mockRejectedValue(serverError),
      updateSubject: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(SubjectEditorView, 'old-slug', 'subject')
    await flushPromises()

    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.text()).toContain('Could not load this subject')
    expect(headerSave(wrapper).attributes('disabled')).toBeDefined()
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateSubject).not.toHaveBeenCalled()
  })

  it('still loads the subject when the track list fails', async () => {
    resetApi({
      listTracks: vi.fn().mockRejectedValue(serverError),
      getSubject: vi.fn().mockResolvedValue({ slug: 'old-slug', title: 'S', track_slug: 'tr' }),
    })
    const wrapper = mountView(SubjectEditorView, 'old-slug', 'subject')
    await flushPromises()

    expect(mockAdmin.getSubject).toHaveBeenCalledWith('old-slug')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('saves to the new slug after a rename', async () => {
    resetApi({
      getSubject: vi.fn().mockResolvedValue({ slug: 'old-slug', title: 'S', track_slug: 'tr' }),
      updateSubject: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(SubjectEditorView, 'old-slug', 'subject')
    await flushPromises()

    wrapper.find('input.font-mono').setValue('new-slug')
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateSubject).toHaveBeenLastCalledWith('old-slug', expect.objectContaining({ slug: 'new-slug' }))

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateSubject).toHaveBeenLastCalledWith('new-slug', expect.objectContaining({ slug: 'new-slug' }))
  })
})

describe('AdminBookEditorView', () => {
  it('shows an error instead of the form when the book fails to load', async () => {
    resetApi({
      getBook: vi.fn().mockRejectedValue(serverError),
      updateBook: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(AdminBookEditorView, 'old-slug')
    await flushPromises()

    expect(wrapper.find('input.font-mono').exists()).toBe(false)
    expect(wrapper.text()).toContain('Could not load this book')
    expect(headerSave(wrapper).attributes('disabled')).toBeDefined()
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateBook).not.toHaveBeenCalled()
  })

  it('saves to the new slug after a rename', async () => {
    resetApi({
      getBook: vi.fn().mockResolvedValue({ slug: 'old-slug', title: 'B', tags: [], volumes: [] }),
      updateBook: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(AdminBookEditorView, 'old-slug')
    await flushPromises()

    wrapper.find('input.font-mono').setValue('new-slug')
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateBook).toHaveBeenLastCalledWith('old-slug', expect.objectContaining({ slug: 'new-slug' }))

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateBook).toHaveBeenLastCalledWith('new-slug', expect.objectContaining({ slug: 'new-slug' }))
  })
})

describe('LessonEditorView', () => {
  const lesson = { slug: 'old-slug', title: 'L', subject_slug: 's', status: 'draft', content_blocks: [], translations: {} }

  it('stops the loading skeleton when the track list fails', async () => {
    resetApi({
      listTracks: vi.fn().mockRejectedValue(serverError),
      getLesson: vi.fn().mockResolvedValue(lesson),
    })
    const wrapper = mountView(LessonEditorView, 'old-slug', 'lesson')
    await flushPromises()

    expect(wrapper.find('.animate-pulse').exists()).toBe(false)
    expect(mockAdmin.getLesson).toHaveBeenCalledWith('old-slug')
    expect(wrapper.find('input.font-mono').exists()).toBe(true)
  })

  it('shows an error and blocks save when the lesson fails to load', async () => {
    resetApi({
      getLesson: vi.fn().mockRejectedValue(serverError),
      updateLesson: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(LessonEditorView, 'old-slug', 'lesson')
    await flushPromises()

    expect(wrapper.find('.animate-pulse').exists()).toBe(false)
    expect(wrapper.find('input.font-mono').exists()).toBe(false)
    expect(wrapper.text()).toContain('Could not load lesson')
    expect(headerSave(wrapper).attributes('disabled')).toBeDefined()
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateLesson).not.toHaveBeenCalled()
  })

  it('saves to the new slug after a rename', async () => {
    resetApi({
      getLesson: vi.fn().mockResolvedValue(lesson),
      updateLesson: vi.fn().mockResolvedValue({}),
    })
    const wrapper = mountView(LessonEditorView, 'old-slug', 'lesson')
    await flushPromises()

    wrapper.find('input.font-mono').setValue('new-slug')
    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateLesson).toHaveBeenLastCalledWith('old-slug', expect.objectContaining({ slug: 'new-slug' }))

    await headerSave(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateLesson).toHaveBeenLastCalledWith('new-slug', expect.objectContaining({ slug: 'new-slug' }))
  })
})
