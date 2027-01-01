// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { reactive } from 'vue'
import { config, mount, flushPromises } from '@vue/test-utils'
import { i18n } from '@/i18n'
import '@/i18n/admin'
import LessonEditorView from './LessonEditorView.vue'

// The i18n module reads localStorage as it loads, so it needs one before the imports run.
vi.hoisted(() => { globalThis.localStorage = { getItem: () => null, setItem: () => {} } })
config.global.plugins = [i18n]

const { mockRouter, mockAdmin, mockCurriculum } = vi.hoisted(() => ({
  mockRouter: { replace: vi.fn() },
  mockAdmin: {},
  mockCurriculum: {},
}))

const mockRoute = reactive({ params: {}, query: {} })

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

const lesson = {
  slug: 'lesson-a', title: 'Lesson A', subject_slug: 'fiqh', status: 'draft',
  summary: '', estimated_minutes: 12, order: 3, content_blocks: [],
  translations: {
    fr: { title: 'Leçon A', summary: '', content_blocks: [], edited: true, is_outdated: false },
  },
}

function headerButton(wrapper, text) {
  return wrapper.findAll('button').find(b => b.text() === text)
}

function retranslateButton(wrapper) {
  return wrapper.findAll('button').find(b => b.text() === 'Re-translate')
}

// Opens the French tab, where the Re-translate button sits in the banner.
async function openFrench(wrapper) {
  await wrapper.findAll('button').find(b => b.text().startsWith('Français')).trigger('click')
  await flushPromises()
}

describe('LessonEditorView translation', () => {
  beforeEach(() => {
    mockRoute.params = { lesson: 'lesson-a' }
    mockRoute.query = {}
    mockAdmin.listTracks = vi.fn().mockResolvedValue([])
    mockAdmin.getLesson = vi.fn().mockResolvedValue(structuredClone(lesson))
    mockAdmin.updateLesson = vi.fn().mockResolvedValue({})
    mockAdmin.generateTranslation = vi.fn().mockResolvedValue({
      translation: { title: 'New', summary: '', content_blocks: [], edited: false },
    })
    mockCurriculum.getLanguages = vi.fn().mockResolvedValue([{ code: 'fr', name: 'Français' }])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('does not translate or save while the lesson has unsaved edits', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    const wrapper = mount(LessonEditorView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()

    wrapper.find('input.font-mono').setValue('lesson-a-renamed')
    await flushPromises()
    await openFrench(wrapper)
    await retranslateButton(wrapper).trigger('click')
    await flushPromises()

    expect(mockAdmin.generateTranslation).not.toHaveBeenCalled()
    expect(mockAdmin.updateLesson).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Save the lesson before translating.')
  })

  it('does not publish as a side effect of translating an unsaved status change', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    const wrapper = mount(LessonEditorView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()

    await wrapper.find('button[role="switch"]').trigger('click')
    await flushPromises()
    await openFrench(wrapper)
    await retranslateButton(wrapper).trigger('click')
    await flushPromises()

    expect(mockAdmin.updateLesson).not.toHaveBeenCalled()
    expect(mockAdmin.generateTranslation).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Save the lesson before translating.')
  })

  it('asks before replacing a manually edited translation', async () => {
    const confirm = vi.fn(() => false)
    vi.stubGlobal('confirm', confirm)
    const wrapper = mount(LessonEditorView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()

    await openFrench(wrapper)
    await retranslateButton(wrapper).trigger('click')
    await flushPromises()

    expect(confirm).toHaveBeenCalledTimes(1)
    expect(mockAdmin.generateTranslation).not.toHaveBeenCalled()
  })

  it('translates a clean lesson when the overwrite is confirmed', async () => {
    vi.stubGlobal('confirm', vi.fn(() => true))
    const wrapper = mount(LessonEditorView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()

    await openFrench(wrapper)
    await retranslateButton(wrapper).trigger('click')
    await flushPromises()

    expect(mockAdmin.generateTranslation).toHaveBeenCalledWith('lesson-a', 'fr')
    expect(mockAdmin.updateLesson).not.toHaveBeenCalled()
  })
})

describe('LessonEditorView save payload', () => {
  beforeEach(() => {
    mockRoute.params = { lesson: 'lesson-a' }
    mockRoute.query = {}
    mockAdmin.listTracks = vi.fn().mockResolvedValue([])
    mockAdmin.getLesson = vi.fn().mockResolvedValue(structuredClone({ ...lesson, translations: {} }))
    mockAdmin.updateLesson = vi.fn().mockResolvedValue({})
    mockCurriculum.getLanguages = vi.fn().mockResolvedValue([])
  })

  it('omits blank estimated minutes and order instead of sending empty strings', async () => {
    const wrapper = mount(LessonEditorView, { global: { stubs: { RouterLink: true } } })
    await flushPromises()

    const [order, minutes] = wrapper.findAll('input[type="number"]')
    await order.setValue('')
    await minutes.setValue('')
    await headerButton(wrapper, 'Save Changes').trigger('click')
    await flushPromises()

    const payload = mockAdmin.updateLesson.mock.calls[0][1]
    expect(payload.order).toBeUndefined()
    expect(payload.estimated_minutes).toBeUndefined()
  })
})
