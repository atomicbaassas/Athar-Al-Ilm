// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { reactive } from 'vue'
import { config, mount, flushPromises } from '@vue/test-utils'
import AdminTrackDetailView from './AdminTrackDetailView.vue'
import { i18n } from '@/i18n'
import '@/i18n/admin'

// The i18n module reads localStorage on import.
vi.hoisted(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }))
config.global.plugins = [i18n]

const { mockRouter, mockAdmin } = vi.hoisted(() => ({
  mockRouter: { replace: vi.fn() },
  mockAdmin: {},
}))

const mockRoute = reactive({ params: {}, query: {} })
mockRouter.replace.mockImplementation(loc => {
  mockRoute.params = { ...loc.params }
})

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))
vi.mock('@/api/admin', () => ({ adminApi: mockAdmin }))
vi.mock('@/stores/features', () => ({
  useFeaturesStore: () => ({ isEnabled: () => false }),
}))
vi.mock('vue-chartjs', () => ({ Bar: { name: 'Bar', render: () => null } }))
vi.mock('chart.js', () => ({
  Chart: { register: () => {} },
  CategoryScale: {}, LinearScale: {}, BarElement: {}, Tooltip: {},
}))

const serverError = Object.assign(new Error('boom'), { response: { status: 500 } })

const track = {
  slug: 'old-slug', title: 'Foundations', description: '', thumbnail_url: '',
  order: 0, is_published: true,
}

function resetApi(overrides) {
  for (const k of Object.keys(mockAdmin)) delete mockAdmin[k]
  Object.assign(mockAdmin, {
    getTrack: vi.fn().mockResolvedValue(track),
    updateTrack: vi.fn().mockResolvedValue({ ...track }),
    listSubjects: vi.fn().mockResolvedValue([]),
    listLessons: vi.fn().mockResolvedValue([]),
    getTrackStats: vi.fn().mockResolvedValue(null),
    ...overrides,
  })
}

function mountView(slug = 'old-slug') {
  mockRoute.params = { slug }
  return mount(AdminTrackDetailView, {
    global: {
      stubs: { RouterLink: true, Bar: true },
      directives: { tooltip: {} },
    },
  })
}

function saveButton(wrapper) {
  return wrapper.findAll('button').find(b => b.text() === 'Save Track')
}

function slugInput(wrapper) {
  return wrapper.find('input.font-mono')
}

beforeEach(() => {
  mockRouter.replace.mockClear()
  mockRoute.params = {}
  mockRoute.query = {}
})

describe('AdminTrackDetailView', () => {
  it('keeps saving to the new slug after a rename', async () => {
    resetApi()
    const wrapper = mountView('old-slug')
    await flushPromises()

    slugInput(wrapper).setValue('new-slug')
    await saveButton(wrapper).trigger('click')
    await flushPromises()

    expect(mockAdmin.updateTrack).toHaveBeenLastCalledWith('old-slug', expect.objectContaining({ slug: 'new-slug' }))
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'admin-track-detail', params: { slug: 'new-slug' } })

    await saveButton(wrapper).trigger('click')
    await flushPromises()
    expect(mockAdmin.updateTrack).toHaveBeenLastCalledWith('new-slug', expect.objectContaining({ slug: 'new-slug' }))
  })

  it('shows an error and no form when the track fails to load', async () => {
    resetApi({ getTrack: vi.fn().mockRejectedValue(serverError) })
    const wrapper = mountView('old-slug')
    await flushPromises()

    expect(wrapper.text()).toContain('Could not load this track')
    expect(wrapper.text()).not.toContain('Track not found.')
    expect(saveButton(wrapper)).toBeUndefined()
    expect(mockAdmin.updateTrack).not.toHaveBeenCalled()
  })

  it('shows the backend detail when a subject delete is refused', async () => {
    const subject = { slug: 'fiqh', title: 'Fiqh', is_published: true, order: 0 }
    const refused = Object.assign(new Error('bad'), {
      response: { status: 400, data: { detail: 'Delete this subject’s lessons first.' } },
    })
    resetApi({
      listSubjects: vi.fn().mockResolvedValue([subject]),
      deleteSubject: vi.fn().mockRejectedValue(refused),
    })
    const wrapper = mountView('old-slug')
    await flushPromises()

    await wrapper.find('button[aria-label="Delete subject"]').trigger('click')
    const confirm = wrapper.findAll('button').find(b => b.text() === 'Delete')
    await confirm.trigger('click')
    await flushPromises()

    expect(mockAdmin.deleteSubject).toHaveBeenCalledWith('fiqh')
    expect(wrapper.text()).toContain('Delete this subject’s lessons first.')
  })
})
