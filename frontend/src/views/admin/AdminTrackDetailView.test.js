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

const { mockAdmin } = vi.hoisted(() => ({ mockAdmin: {} }))

const mockRoute = reactive({ params: {}, query: {} })

vi.mock('vue-router', async importOriginal => ({
  ...(await importOriginal()),
  useRoute: () => mockRoute,
  useRouter: () => ({ push: vi.fn() }),
}))
vi.mock('@/api/admin', () => ({ adminApi: mockAdmin }))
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
      stubs: { RouterLink: true, RouterView: true, Bar: true },
      directives: { tooltip: {} },
    },
  })
}

function editTrackLink(wrapper) {
  return wrapper.find('router-link-stub.athar-btn-primary')
}

beforeEach(() => {
  mockRoute.params = {}
  mockRoute.query = {}
})

describe('AdminTrackDetailView', () => {
  it('reloads under the new slug after a rename', async () => {
    resetApi()
    mountView('old-slug')
    await flushPromises()

    mockRoute.params = { slug: 'new-slug' }
    await flushPromises()

    expect(mockAdmin.getTrack).toHaveBeenLastCalledWith('new-slug')
    expect(mockAdmin.listSubjects).toHaveBeenLastCalledWith('new-slug')
  })

  it('shows an error and no edit button when the track fails to load', async () => {
    resetApi({ getTrack: vi.fn().mockRejectedValue(serverError) })
    const wrapper = mountView('old-slug')
    await flushPromises()

    expect(wrapper.text()).toContain('Could not load this track')
    expect(wrapper.text()).not.toContain('Track not found.')
    expect(editTrackLink(wrapper).exists()).toBe(false)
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

    await wrapper.find('button[aria-label="Actions for Fiqh"]').trigger('click')
    await wrapper.findAll('button').find(b => b.text() === 'Delete subject').trigger('click')
    const confirm = wrapper.findAll('button').find(b => b.text() === 'Delete')
    await confirm.trigger('click')
    await flushPromises()

    expect(mockAdmin.deleteSubject).toHaveBeenCalledWith('fiqh')
    expect(wrapper.text()).toContain('Delete this subject’s lessons first.')
  })
})
