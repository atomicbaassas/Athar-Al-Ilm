// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useSsrDataStore } from '@/stores/ssrData'
import { createI18n } from 'vue-i18n'
import en from '@/i18n/en.json'
import LibraryView from './LibraryView.vue'

const { mockLibrary } = vi.hoisted(() => ({
  mockLibrary: {
    getBooks: vi.fn(),
    getCategories: vi.fn(),
  },
}))

vi.mock('@/api/library', () => ({ libraryApi: mockLibrary }))
vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: 'https://example.test' }))

const books = [
  { id: 1, slug: 'kitab-tawhid', title: 'Kitab at-Tawhid', author: 'Ibn Baz', category: 'Aqidah', cover_url: '' },
  { id: 2, slug: 'riyadh-salihin', title: 'Riyadh as-Salihin', author: 'An-Nawawi', category: 'Hadith', cover_url: 'https://cdn.test/riyadh.jpg' },
]

const mounted = []

function mountView() {
  const wrapper = mount(LibraryView, {
    global: {
      plugins: [createI18n({ legacy: false, locale: 'en', messages: { en } })],
      directives: { dock: {} },
      stubs: {
        PageShell: { template: '<div><slot /></div>' },
        PageHeader: { props: ['title', 'description'], template: '<header>{{ title }}</header>' },
        EmptyState: true,
        RouterLink: { props: ['to'], template: '<a><slot /></a>' },
      },
    },
  })
  mounted.push(wrapper)
  return wrapper
}

beforeEach(() => {
  setActivePinia(createPinia())
  useSsrDataStore().set('library:books', books)
  mockLibrary.getBooks.mockResolvedValue(books)
  mockLibrary.getCategories.mockResolvedValue([])
})

afterEach(() => {
  while (mounted.length) mounted.pop().unmount()
})

describe('LibraryView covers', () => {
  it('uses the branded cover for books without a cover image', async () => {
    const wrapper = mountView()
    await flushPromises()

    const covers = wrapper.findAll('.cover-pattern')
    expect(covers).toHaveLength(1)
    expect(covers[0].element.parentElement.textContent).toContain('Kitab at-Tawhid')
  })

  it('removes the uppercase category tag from fallbacks', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.html()).not.toContain('uppercase')
    expect(wrapper.text()).not.toContain('Aqidah')
  })

  it('keeps the real cover image when it loads', async () => {
    const wrapper = mountView()
    await flushPromises()

    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('https://cdn.test/riyadh.jpg')
  })

  it('falls back to the branded cover when the real image fails', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('img').trigger('error')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.text()).toContain('Riyadh as-Salihin')
  })
})
