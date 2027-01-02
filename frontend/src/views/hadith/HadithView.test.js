// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createI18n } from 'vue-i18n'
import { createMemoryHistory, createRouter } from 'vue-router'
import en from '@/i18n/en.json'
import HadithView from './HadithView.vue'

vi.mock('@/composables/useSeo', () => ({ useSeo: () => {}, SEO_ORIGIN: '' }))
vi.mock('@/api/hadeeth', () => ({
  hadeethApi: {
    categories: async () => [{ id: '1', title: 'Creed', hadeeths_count: 1, parent_id: null }],
    list: async () => ({ data: [{ id: '9', title: 'Actions are by intentions' }] }),
    search: async phrase => (phrase.includes('‘Ā’ishah')
      ? [{ id: '7', title: 'On fasting', hadith_text_highlights: '<mark>‘Ā’ishah</mark> reported' }]
      : []),
    one: async () => ({ id: '9', hadeeth_ar: 'نص', hadeeth: 'Text', explanation: 'Why' }),
  },
}))
vi.mock('./topicBooks.json', () => ({ default: { books: ['bukhari'], masks: { 9: 1 } } }))
vi.mock('@/api/ummahHadith', () => ({
  UMMAH_STRONG_COLLECTIONS: ['bukhari'],
  ummahHadithApi: {
    collections: async () => ({ collections: [{ key: 'bukhari', name: 'Sahih al-Bukhari', arabic_name: 'صحيح البخاري', total_hadiths: 100 }] }),
    list: async () => ({ hadiths: [], total_pages: 1 }),
    one: async () => ({ hadithnumber: 5, arabic: 'نص', english: 'Text' }),
  },
}))

async function mountAt(path, { wide = false } = {}) {
  window.matchMedia = () => ({ matches: wide, addEventListener() {}, removeEventListener() {} })
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/hadith', component: HadithView }] })
  await router.push(path)
  const i18n = createI18n({ legacy: false, locale: 'en', messages: { en } })
  const wrapper = mount(HadithView, { global: { plugins: [router, i18n] } })
  await flushPromises()
  return { wrapper, router }
}

const button = (wrapper, text) => wrapper.findAll('button').find(b => b.text().includes(text))
// Opens the filter sheet and takes a choice from it.
async function filterBy(wrapper, name) {
  await wrapper.get('button[title="Filters"]').trigger('click')
  const sheet = document.querySelector('[role="dialog"]')
  ;[...sheet.querySelectorAll('button')].find(b => b.textContent.trim() === name).click()
  await flushPromises()
}
// The book itself, not the Continue row that also names it.
// The name on the reader's top bar, which opens the list in a sheet.
const barName = (wrapper, name) => wrapper.find(`button[aria-label="Choose a book or topic, now ${name}"]`)
const shelfBook = wrapper => wrapper.findAll('button').find(b => b.text().startsWith('Sahih al-Bukhari'))

afterEach(() => {
  delete window.matchMedia
})

describe('HadithView', () => {
  it('on a phone shows the list, then the topic as its own screen, and back returns', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=topics')
    expect(wrapper.get('aside').classes()).not.toContain('hidden')
    expect(wrapper.get('section.reader').classes()).toContain('hidden')

    await button(wrapper, 'Creed').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ cat: '1' })
    expect(wrapper.get('aside').classes()).toContain('hidden')
    // The topic is named on the bar; the heading is now the narration's own.
    expect(barName(wrapper, 'Creed').exists()).toBe(true)
    expect(wrapper.findAll('h1')).toHaveLength(1)

    router.back()
    await new Promise(resolve => setTimeout(resolve))
    await flushPromises()
    expect(wrapper.get('aside').classes()).not.toContain('hidden')
  })

  it('on a wide screen opens the first topic beside the list without changing the URL', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=topics', { wide: true })
    expect(router.currentRoute.value.query).toEqual({ mode: 'topics' })
    expect(wrapper.get('aside [aria-current="true"]').text()).toContain('Creed')
    expect(wrapper.find('section.reader article').exists()).toBe(true)
  })

  it('finds a narration by words from its title and opens it', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=topics')
    await wrapper.get('input[type="search"]').setValue('intentions')
    await new Promise(resolve => setTimeout(resolve, 350))
    await flushPromises()
    await button(wrapper, 'Actions are by intentions').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ id: '9' })
    expect(wrapper.text()).toContain('Why')
  })

  it('searches the narration text as you type, including marked name spellings', async () => {
    const { wrapper } = await mountAt('/hadith?mode=topics')
    await wrapper.get('input[type="search"]').setValue('aisha')
    await new Promise(resolve => setTimeout(resolve, 350))
    await flushPromises()
    expect(wrapper.text()).toContain('On fasting')
    expect(wrapper.get('mark').text()).toBe('‘Ā’ishah')
  })

  it('filters the books by topic and opens that book on the topic', async () => {
    const { wrapper, router } = await mountAt('/hadith')
    await filterBy(wrapper, 'Creed')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    await vi.waitFor(() => expect(wrapper.text()).toContain('1 narrations'))
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', topic: '1' })
    expect(wrapper.text()).toContain('1 narrations')
    expect(wrapper.text()).not.toContain('100 narrations')

    await button(wrapper, 'Sahih al-Bukhari').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', book: 'bukhari', topic: '1' })
    expect(wrapper.text()).toContain('Why')
  })

  it('on a wide screen switches to the topics from the filter sheet', async () => {
    const { wrapper, router } = await mountAt('/hadith', { wide: true })
    await filterBy(wrapper, 'Topics')
    expect(router.currentRoute.value.query).toEqual({ mode: 'topics' })
  })

  it('opens on books by default', async () => {
    const { wrapper } = await mountAt('/hadith')
    expect(wrapper.text()).toContain('Sahih al-Bukhari')
    expect(wrapper.get('button[title="Filters"]').attributes('aria-label')).toBe('Filters')
  })

  it('shows the saved list as its own screen on a phone', async () => {
    const { wrapper } = await mountAt('/hadith?saved=1')
    expect(wrapper.get('section.reader').classes()).not.toContain('hidden')
    expect(wrapper.get('aside').classes()).toContain('hidden')
  })

  it('opens a book narration from a typed reference', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=books')
    await wrapper.get('input[type="search"]').setValue('bukhari 5')
    await button(wrapper, 'narration 5').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', book: 'bukhari', n: '5' })
  })

  it('opens a book from the shelf', async () => {
    const { wrapper, router } = await mountAt('/hadith')
    await shelfBook(wrapper).trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', book: 'bukhari' })
  })

  it('counts the filtered narrations on the shelf', async () => {
    const { wrapper } = await mountAt('/hadith?mode=books&topic=1')
    await vi.waitFor(() => expect(shelfBook(wrapper).text()).toMatch(/Bukhari\s*1\s*narrations/))
  })

  it('on a wide screen shows the shelf, topics and no open book', async () => {
    const { wrapper, router } = await mountAt('/hadith', { wide: true })
    expect(router.currentRoute.value.query).toEqual({})
    expect(shelfBook(wrapper).text()).toContain('100')
    expect(button(wrapper, 'Creed')).toBeTruthy()
    expect(wrapper.find('article').exists()).toBe(false)
  })

  it('offers to continue where the reader stopped, opening the same narration', async () => {
    const { recordLast } = await import('./savedHadith.js')
    recordLast({ id: 'book:bukhari:5', title: 'Sahih al-Bukhari, no. 5' })
    const { wrapper, router } = await mountAt('/hadith')
    await button(wrapper, 'Continue Sahih al-Bukhari, no. 5').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', book: 'bukhari', n: '5' })
  })

  it('changes the reading language from the settings of an open narration', async () => {
    const { wrapper, router } = await mountAt('/hadith?id=9')
    await wrapper.get(`button[aria-label="${en.hadith.settings}"]`).trigger('click')
    const select = document.body.querySelector('[data-testid="hadith-language"]')
    select.value = 'sw'
    select.dispatchEvent(new Event('change'))
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ id: '9', lang: 'sw' })
    wrapper.unmount()
  })

  it('goes back to the shelf from the bar, keeping the topic', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=books&book=bukhari&topic=1')
    await vi.waitFor(() => expect(barName(wrapper, 'Sahih al-Bukhari · Creed').exists()).toBe(true))
    await wrapper.get('button[aria-label="Back to the list"]').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', topic: '1' })
  })

  it('changes book from the sheet on the name, and back still leads to the shelf', async () => {
    const { wrapper, router } = await mountAt('/hadith?mode=books')
    await shelfBook(wrapper).trigger('click')
    await flushPromises()
    const push = vi.spyOn(router, 'push')
    await vi.waitFor(() => expect(barName(wrapper, 'Sahih al-Bukhari').exists()).toBe(true))
    await barName(wrapper, 'Sahih al-Bukhari').trigger('click')
    const sheet = document.querySelector('[role="dialog"]')
    const search = sheet.querySelector('input[type="search"]')
    search.value = 'bukhari 5'
    search.dispatchEvent(new Event('input'))
    await flushPromises()
    ;[...sheet.querySelectorAll('button')].find(b => /Bukhari.*5$/.test(b.textContent.trim())).click()
    await flushPromises()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(router.currentRoute.value.query).toEqual({ mode: 'books', book: 'bukhari', n: '5' })
    expect(push).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(barName(wrapper, 'Sahih al-Bukhari').exists()).toBe(true))
    await wrapper.get('button[aria-label="Back to the list"]').trigger('click')
    await vi.waitFor(() => expect(router.currentRoute.value.query).toEqual({ mode: 'books' }))
    wrapper.unmount()
  })

  it('searches the topics in the sheet', async () => {
    const { wrapper } = await mountAt('/hadith?cat=1')
    await vi.waitFor(() => expect(barName(wrapper, 'Creed').exists()).toBe(true))
    await barName(wrapper, 'Creed').trigger('click')
    const sheet = document.querySelector('[role="dialog"]')
    expect(sheet.querySelector('[aria-current="true"]').textContent).toContain('Creed')
    const search = sheet.querySelector('input[type="search"]')
    search.value = 'zzz'
    search.dispatchEvent(new Event('input'))
    await flushPromises()
    expect(sheet.textContent).toContain(en.hadith.noResults)
    wrapper.unmount()
  })

  it('says so when a link names a book that does not exist', async () => {
    const { wrapper } = await mountAt('/hadith?mode=books&book=nothing')
    expect(wrapper.findAll('h1')).toHaveLength(1)
    expect(wrapper.text()).toContain(en.hadith.empty)
  })
})
