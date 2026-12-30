<template>
  <!-- Pattern 8: Split Pane. Wide screens: list panel beside the reader. Phones: the list, then its own screen. -->
  <PageShell width="list">
    <PageHeader :title="header.title" :description="header.description" />

    <div class="flex flex-col gap-8">
      <button
        v-if="!detailOpen && !query.saved && lastViewed"
        type="button"
        class="athar-card flex min-h-11 items-center justify-between gap-3 text-start hover:border-brand/40"
        @click="go({ id: lastViewed.id })"
      >
        <span class="min-w-0">
          <span class="block text-xs font-semibold text-brand">{{ t('hadith.continueReading') }}</span>
          <span class="line-clamp-1 text-sm font-semibold text-gray-900" dir="auto">{{ lastViewed.title || t('hadith.encyclopediaNumber', { n: lastViewed.id }) }}</span>
        </span>
        <i class="pi pi-arrow-right shrink-0 text-sm text-brand rtl:rotate-180" aria-hidden="true" />
      </button>

      <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <!-- List panel -->
        <aside
          class="min-w-0 lg:col-span-4 lg:block"
          :class="detailOpen ? 'hidden' : ''"
          :aria-label="mode === 'topics' ? t('hadith.categories') : t('hadith.books')"
        >
          <div class="flex flex-col gap-4 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:rounded-2xl lg:border lg:border-gray-200 lg:bg-white lg:p-3">
            <div class="flex gap-2 lg:flex-wrap">
              <HadithPicker
                class="order-1 lg:order-3 lg:basis-full"
                :class="mode === 'topics' ? 'lg:hidden' : ''"
                :model-value="picked"
                :topics="topCategories"
                :other-view="otherView"
                @pick="pick"
              />
              <template v-if="mode === 'topics'">
                <HadithSearchInput v-model="topicQuery" class="min-w-0 flex-1" :label="t('hadith.searchTopics')" />
                </template>
              <HadithSearchInput v-else v-model="bookQuery" class="min-w-0 flex-1" :label="t('hadith.searchBooks')" />
              <HadithLanguageSelect class="order-2" :model-value="language" :languages="LANGUAGES" @update:model-value="setLanguage" />
            </div>
            <button
              type="button"
              class="flex min-h-11 items-center justify-between rounded-xl border px-3 text-xs font-semibold"
              :class="query.saved ? 'border-brand bg-brand-muted text-brand' : 'border-gray-200 text-gray-700 hover:text-brand'"
              :aria-pressed="query.saved ? 'true' : 'false'"
              @click="go(query.saved ? { mode: mode === 'books' ? 'books' : 'topics' } : { saved: '1' }, { replace: true })"
            >
              <span class="inline-flex items-center gap-2"><i class="pi pi-bookmark" aria-hidden="true" />{{ t('hadith.savedTitle') }}</span>
              <span class="tabular-nums text-gray-500">{{ savedList.length }}</span>
            </button>

            <div class="flex flex-col gap-4 lg:min-h-0 lg:overflow-y-auto lg:overscroll-contain">
              <button
                type="button"
                class="hidden lg:flex min-h-11 shrink-0 items-center justify-between gap-2 px-1 text-xs font-semibold uppercase tracking-wide"
                :class="mode === 'books' ? 'text-brand' : 'text-gray-500 hover:text-brand'"
                :aria-expanded="mode === 'books'"
                @click="go({ mode: 'books' })"
              >
                {{ t('hadith.modeBooks') }}
                <i class="pi text-xs" :class="mode === 'books' ? 'pi-chevron-down' : 'pi-chevron-right rtl:rotate-180'" aria-hidden="true" />
              </button>

              <template v-if="mode === 'books'">
                <div v-if="bookLoading" class="space-y-2">
                  <div v-for="n in 6" :key="n" class="h-24 rounded-xl bg-gray-100 animate-pulse" />
                </div>
                <p v-else-if="bookError" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
                <template v-else>
                  <ul v-if="references.length" role="list" class="flex flex-col gap-2">
                    <li v-for="ref_ in references" :key="ref_.book.key">
                      <button type="button" class="athar-btn-secondary w-full" @click="go({ mode: 'books', book: ref_.book.key, n: ref_.number })">
                        {{ t('hadith.openReference', { book: bookName(ref_.book, language), n: ref_.number }) }}
                      </button>
                    </li>
                  </ul>
                  <p v-if="filterTopic && splitError" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
                  <p v-else-if="filterTopic && !split" class="text-sm text-gray-500">{{ t('hadith.searching') }}</p>
                  <ul v-else-if="bookMatches.length" role="list" class="flex flex-col gap-2 lg:gap-1">
                    <li v-for="book in bookMatches" :key="book.key">
                      <HadithBookRow
                        :book="book"
                        :language="language"
                        :step="books.indexOf(book)"
                        :count="split ? split[book.key].size : null"
                        :selected="activeBook?.key === book.key"
                        @select="key => go({ mode: 'books', book: key, topic: query.topic })"
                      />
                    </li>
                  </ul>
                  <p v-else-if="!references.length" class="text-sm text-gray-500">{{ t('hadith.noResults') }}</p>
                  <p v-if="filterTopic" class="text-xs text-gray-500">{{ t('hadith.topicCountNote') }}</p>
                  <HadithCoverCredits :books="books" />
                </template>

                <!-- Book text search -->
                <div v-if="!filterTopic" class="mb-3">
                  <HadithSearchInput
                    v-model="bookSearchQuery"
                    class="min-w-0 flex-1"
                    :label="activeBook ? t('hadith.searchInBook') : t('hadith.searchAllBooks')"
                  />
                </div>

                <div v-if="bookSearchQuery.trim().length >= 3" class="mt-2">
                  <div v-if="bookSearchState === 'loading'" class="flex flex-col gap-2">
                    <div v-for="n in 3" :key="n" class="athar-card h-48 animate-pulse bg-gray-50" />
                  </div>
                  <p v-else-if="bookSearchState === 'error'" class="text-sm text-red-600">
                    {{ t('hadith.loadError') }}
                  </p>
                  <ul
                    v-else-if="bookSearchResults.length"
                    role="list"
                    class="flex flex-col gap-2 mt-2"
                  >
                    <li v-for="row in bookSearchResults" :key="row.id" class="mb-2">
                      <HadithCard v-bind="bookSearchCardProps(row)" />
                      <button
                        type="button"
                        class="text-xs text-brand hover:underline mt-1"
                        @click="go({ mode: 'books', book: row.collection, n: row.hadithnumber }, { replace: true })"
                      >
                        {{ t('hadith.open') }}
                      </button>
                    </li>
                  </ul>
                  <p v-else class="text-sm text-gray-500 mt-2">
                    {{ t('hadith.noBookSearchResults') }}
                  </p>
                </div>
              </template>

              <button
                type="button"
                class="hidden lg:flex min-h-11 shrink-0 items-center justify-between gap-2 px-1 text-xs font-semibold uppercase tracking-wide"
                :class="mode === 'topics' ? 'text-brand' : 'text-gray-500 hover:text-brand'"
                :aria-expanded="mode === 'topics'"
                @click="go({ mode: 'topics' })"
              >
                {{ t('hadith.modeTopics') }}
                <i class="pi text-xs" :class="mode === 'topics' ? 'pi-chevron-down' : 'pi-chevron-right rtl:rotate-180'" aria-hidden="true" />
              </button>

              <template v-if="mode === 'topics'">
                <div v-if="catLoading" class="space-y-2">
                  <div v-for="n in 7" :key="n" class="h-16 rounded-xl bg-gray-100 animate-pulse" />
                </div>
                <p v-else-if="catError" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
                <template v-else>
                  <HadithTopicList
                    v-if="topicMatches.length"
                    :topics="topicMatches"
                    :active-id="activeCategory?.id"
                    @select="id => go({ cat: String(id) })"
                  />

                  <section v-if="searching" class="space-y-2" aria-live="polite">
                    <h2 class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ t('hadith.narrationResults') }}</h2>
                    <p v-if="searchState === 'loading'" class="text-sm text-gray-500">{{ t('hadith.searching') }}</p>
                    <p v-else-if="searchState === 'error'" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
                    <p v-else-if="!results.length" class="text-sm text-gray-500">{{ t('hadith.noResults') }}</p>
                    <template v-else>
                      <p v-if="results.length > MAX_RESULTS" class="text-xs text-gray-500">
                        {{ t('hadith.searchMore', { shown: MAX_RESULTS, total: results.length }) }}
                      </p>
                      <ul role="list" class="flex flex-col gap-2">
                        <li v-for="row in results.slice(0, MAX_RESULTS)" :key="row.id">
                          <button
                            type="button"
                            class="w-full min-h-11 rounded-xl border border-gray-200 bg-white p-3 text-start text-sm leading-relaxed hover:border-brand/40"
                            :class="String(row.id) === narrationId ? '!border-brand bg-brand-muted' : ''"
                            dir="auto"
                            @click="go({ id: String(row.id) })"
                          >
                            <span class="line-clamp-2 font-semibold">{{ row.title }}</span>
                            <span v-if="row.excerpt" class="mt-1 block text-xs leading-relaxed text-gray-600">
                              <template v-for="(part, i) in row.excerpt" :key="i">
                                <mark v-if="part.hit" class="rounded bg-brand-muted text-brand">{{ part.text }}</mark>
                                <template v-else>{{ part.text }}</template>
                              </template>
                            </span>
                          </button>
                        </li>
                      </ul>
                    </template>
                  </section>
                </template>
              </template>
            </div>
          </div>
        </aside>

        <!-- Reader: a panel on wide screens, its own screen on phones -->
        <section
          class="min-w-0 lg:col-span-8 lg:block lg:rounded-2xl lg:border lg:border-gray-200 lg:bg-white lg:p-3"
          :class="detailOpen ? '' : 'hidden'"
        >
          <div v-if="savedOpen && !query.id" class="space-y-2">
              <p v-if="!savedList.length" class="athar-card border-dashed py-12 text-center text-sm text-gray-500">{{ t('hadith.savedEmpty') }}</p>
              <button
                v-for="row in savedList"
                :key="row.id"
                type="button"
                class="athar-card flex min-h-11 w-full items-center justify-between gap-3 text-start text-sm font-semibold hover:border-brand/40"
                @click="go({ id: row.id })"
              >
                <span class="line-clamp-2" dir="auto">{{ row.title || t('hadith.encyclopediaNumber', { n: row.id }) }}</span>
                <i class="pi pi-chevron-right shrink-0 text-xs text-gray-400 rtl:rotate-180" aria-hidden="true" />
              </button>
          </div>
          <HadithTopicPane
            v-else-if="mode === 'topics' && (activeCategory || narrationId || query.id)"
            :language="language"
            :language-name="languageName"
            :category-id="activeCategory?.id ?? null"
            :narration-id="narrationId || query.id ? String(query.id) : null"
            :title="activeCategory?.title"
            :step="activeCategory ? topCategories.indexOf(activeCategory) : 0"
            :titles="titles"
            @open="id => go({ cat: activeCategory && String(activeCategory.id), id: String(id) }, { replace: true })"
          >
            <template #tools>
              <HadithPicker class="lg:hidden" :model-value="picked" :topics="topCategories" :other-view="otherView" @pick="pick" />
              <HadithLanguageSelect class="lg:hidden" :model-value="language" :languages="LANGUAGES" @update:model-value="setLanguage" />
            </template>
          </HadithTopicPane>
          <HadithTopicPane
            v-else-if="mode === 'books' && activeBook && filterTopic && split"
            :key="activeBook.key"
            :language="language"
            :language-name="languageName"
            :category-id="filterTopic.id"
            :narration-id="narrationId"
            :title="`${bookName(activeBook, language)} · ${filterTopic.title}`"
            :prefer-book="activeBook.key"
            :step="topCategories.indexOf(filterTopic)"
            :titles="titles"
            :only="split[activeBook.key]"
            @open="id => go({ mode: 'books', book: activeBook.key, topic: query.topic, id: String(id) }, { replace: true })"
          >
            <template #tools>
              <HadithPicker class="lg:hidden" :model-value="picked" :topics="topCategories" :other-view="otherView" @pick="pick" />
              <HadithLanguageSelect class="lg:hidden" :model-value="language" :languages="LANGUAGES" @update:model-value="setLanguage" />
            </template>
          </HadithTopicPane>
          <HadithBookPane
            v-else-if="mode === 'books' && activeBook && !query.topic"
            :book="activeBook"
            :language="language"
            :number="query.n ? String(query.n) : null"
            @open="n => go({ mode: 'books', book: activeBook.key, n: String(n) }, { replace: true })"
            @jump="jumpTo"
          >
            <template #tools>
              <HadithPicker class="lg:hidden" :model-value="picked" :topics="topCategories" :other-view="otherView" @pick="pick" />
              <HadithLanguageSelect class="lg:hidden" :model-value="language" :languages="LANGUAGES" @update:model-value="setLanguage" />
            </template>
          </HadithBookPane>
        </section>
      </div>
    </div>
  </PageShell>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import { hadeethApi } from '@/api/hadeeth'
import { UMMAH_STRONG_COLLECTIONS, ummahHadithApi } from '@/api/ummahHadith'
import HadithTopicList from './HadithTopicList.vue'
import HadithTopicPane from './HadithTopicPane.vue'
import HadithBookRow from './HadithBookRow.vue'
import HadithBookPane from './HadithBookPane.vue'
import HadithSearchInput from './HadithSearchInput.vue'
import HadithPicker from './HadithPicker.vue'
import HadithLanguageSelect from './HadithLanguageSelect.vue'
import HadithCoverCredits from './HadithCoverCredits.vue'
import { bookName } from './citations.js'
import { lastViewed, savedList } from './savedHadith.js'
import { loadBookIndex, splitByBook } from './topicBooks.js'
import { createTitleIndex, excerpt, isArabic, matches, normalizeForSearch, parseReference, queryVariants } from './hadithSearch.js'

const LANGUAGES = [
  { code: 'en', native: 'English', short: 'EN' },
  { code: 'ar', native: 'العربية', short: 'AR' },
  { code: 'sw', native: 'Kiswahili', short: 'SW' },
]
const MAX_RESULTS = 100

const { t, locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const router = useRouter()

useSeo(() => {
  const title = t('hadith.title')
  const description = t('hadith.subtitle')
  const url = `${SEO_ORIGIN}/hadith`
  return {
    title,
    description,
    url,
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: title,
          description,
          url,
          inLanguage: ['en', 'ar', 'sw'],
          isPartOf: { '@id': `${SEO_ORIGIN}/#website` },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Athar Al \'Ilm', item: `${SEO_ORIGIN}/` },
            { '@type': 'ListItem', position: 2, name: title, item: url },
          ],
        },
      ],
    },
  }
})

// The URL is the state, so the phone's back gesture returns to the list.
const query = computed(() => route.query)
// Books open first; topic links carry mode=topics, a topic or a narration.
const mode = computed(() => {
  const q = query.value
  if (q.mode === 'topics' || q.cat) return 'topics'
  return q.id && !q.book && !q.topic ? 'topics' : 'books'
})
const defaultLanguage = computed(() => (['ar', 'sw'].includes(locale.value) ? locale.value : 'en'))
const language = computed(() =>
  LANGUAGES.some(l => l.code === query.value.lang) ? query.value.lang : defaultLanguage.value,
)
const languageName = computed(() => LANGUAGES.find(l => l.code === language.value).native)
const narrationId = computed(() => (query.value.id ? String(query.value.id) : null))
const savedOpen = computed(() => Boolean(query.value.saved))
const detailOpen = computed(() =>
  mode.value === 'books' ? Boolean(query.value.book) : Boolean(query.value.cat || query.value.id || query.value.saved),
)

function go({ mode: nextMode, ...rest }, { replace = false } = {}) {
  const next = { ...rest }
  if (nextMode === 'books') next.mode = 'books'
  else if (nextMode === 'topics' && !next.cat && !next.id) next.mode = 'topics'
  if (query.value.lang) next.lang = query.value.lang
  for (const key of Object.keys(next)) if (!next[key]) delete next[key]
  router[replace ? 'replace' : 'push']({ query: next })
}

const picked = computed(() => {
  if (mode.value === 'books') return filterTopic.value ? `cat:${filterTopic.value.id}` : ''
  return activeCategory.value ? `cat:${activeCategory.value.id}` : ''
})
const otherView = computed(() => t(mode.value === 'books' ? 'hadith.modeTopics' : 'hadith.modeBooks'))

// On books the picker filters; on topics it opens the topic.
function pick(value) {
  const id = value.startsWith('cat:') ? value.slice(4) : null
  if (value === 'view') go({ mode: mode.value === 'books' ? 'topics' : 'books' })
  else if (mode.value === 'books') go({ mode: 'books', book: query.value.book, topic: id })
  else go(id ? { cat: id } : { mode: 'topics' })
}

// Typing a number updates one history entry instead of adding one per digit.
function jumpTo(n) {
  go({ mode: 'books', book: activeBook.value.key, ...(n ? { n } : {}) }, { replace: Boolean(query.value.n) })
}

function setLanguage(code) {
  router.replace({ query: { ...query.value, lang: code } })
}

// Wide screens open the first item so the panel is never empty.
const wide = ref(false)
let media = null
const onMedia = (event) => {
  wide.value = event.matches
}

const categories = ref([])
const catLoading = ref(true)
const catError = ref(false)
const books = ref([])
const bookLoading = ref(false)
const bookError = ref(false)
let catSeq = 0

const titles = createTitleIndex({
  fetchList: async (lang, categoryId) => {
    const data = await hadeethApi.list({ language: lang, categoryId, page: 1, perPage: 2000 })
    return data?.data || []
  },
})

const topCategories = computed(() => categories.value.filter(c => !c.parent_id))

const activeCategory = computed(() => {
  if (mode.value !== 'topics') return null
  if (query.value.cat) return topCategories.value.find(c => String(c.id) === String(query.value.cat)) || null
  return wide.value && !query.value.id ? topCategories.value[0] || null : null
})

const filterTopic = computed(() =>
  mode.value === 'books' && query.value.topic
    ? topCategories.value.find(c => String(c.id) === String(query.value.topic)) || null
    : null,
)

// Narration ids per book for the filtered topic.
const split = ref(null)
const splitError = ref(false)
let splitSeq = 0

const activeBook = computed(() => {
  if (mode.value !== 'books') return null
  if (query.value.book) return books.value.find(b => b.key === query.value.book) || null
  if (!wide.value) return null
  if (!query.value.topic) return books.value[0] || null
  return books.value.find(b => split.value?.[b.key]?.size) || null
})

// On phones the opened item takes over the page heading.
const header = computed(() => {
  const item = !wide.value && detailOpen.value ? activeBook.value || activeCategory.value : null
  if (item) {
    const narrowed = mode.value === 'books' && filterTopic.value && split.value
    const count = narrowed ? split.value[item.key].size : item.total_hadiths || item.hadeeths_count
    const description = count || narrowed ? `${count} ${t('hadith.narrations')}` : ''
    return {
      title: item.key ? bookName(item, language.value) : item.title,
      description: narrowed ? `${description} · ${filterTopic.value.title}` : description,
    }
  }
  return {
    title: t('hadith.title'),
    description: mode.value === 'topics'
      ? t('hadith.subtitle')
      : filterTopic.value
        ? t('hadith.booksByTopic', { topic: filterTopic.value.title })
        : t('hadith.booksSubtitle'),
  }
})

const topicQuery = ref('')
const bookQuery = ref('')
const bookSearchQuery = ref('')
const bookSearchResults = ref([])
const bookSearchState = ref('ready')
let bookSearchSeq = 0
let bookSearchTimer = null
const results = ref([])
const searchState = ref('ready')
let searchSeq = 0

const searching = computed(() => topicQuery.value.trim().length >= 3)
const bookSearching = computed(() => bookSearchQuery.value.trim().length >= 3)

const topicMatches = computed(() =>
  topCategories.value.filter(c => matches(normalizeForSearch(c.title), topicQuery.value)),
)

let searchTimer = null

async function search(text, lang, topics, mine) {
  const searchLang = isArabic(text) ? 'ar' : lang
  const [found, titled] = await Promise.allSettled([
    Promise.all(queryVariants(text).map(phrase => hadeethApi.search(phrase, searchLang))),
    titles.all(searchLang, topics.map(c => c.id)),
  ])
  if (mine !== searchSeq) return
  const rows = new Map()
  for (const row of found.value?.flatMap(list => list || []) || []) {
    rows.set(String(row.id), { id: row.id, title: row.title, excerpt: excerpt(row.hadith_text_highlights) })
  }
  for (const row of titled.value || []) {
    if (!rows.has(String(row.id)) && matches(row.key, text)) rows.set(String(row.id), row)
  }
  results.value = [...rows.values()]
  searchState.value = !rows.size && found.status === 'rejected' ? 'error' : 'ready'
}

async function searchBooks(text, lang, collectionKey, mine) {
  const searchLang = isArabic(text) ? 'ar' : lang
  try {
    const data = await ummahHadithApi.search({
      collection: collectionKey || undefined,
      q: text.trim(),
      limit: 50,
    })
    if (mine !== bookSearchSeq) return
    bookSearchResults.value = (data?.data?.hadiths || []).map((row) => ({
      id: String(row.id),
      collection: row.collection,
      collection_name: row.collection_name,
      hadithnumber: row.hadithnumber,
      arabic: row.arabic || '',
      translation: row.english || '',
      grade: row.grade || '',
    }))
    bookSearchState.value = 'ready'
  } catch {
    if (mine === bookSearchSeq) bookSearchState.value = 'error'
  }
}

function bookSearchCardProps(row) {
  const book = books.value.find((b) => b.key === row.collection) || row
  return {
    reference: t(
      'hadith.bookNumber',
      { book: bookName(book, language.value), n: row.hadithnumber },
      { locale: language.value },
    ),
    narrationId: String(row.id),
    saveTitle: row.collection_name || book.name,
    shareUrl: `${window.location.origin}/hadith?mode=books&book=${row.collection}&n=${row.hadithnumber}`,
    arabic: row.arabic || '',
    translation: language.value === 'ar' ? '' : (row.english || ''),
    facts: [
      { label: t('hadith.sourceLabel'), value: bookName(book, language.value) },
    ],
    grade: row.grade || '',
  }
}

watch([topicQuery, language, topCategories], ([text, lang, topics]) => {
  const mine = ++searchSeq
  clearTimeout(searchTimer)
  results.value = []
  if (text.trim().length < 3 || !topics.length) return
  searchState.value = 'loading'
  searchTimer = setTimeout(() => search(text.trim(), lang, topics, mine), 300)
})

watch(bookSearchQuery, (value) => {
  const mine = ++bookSearchSeq
  clearTimeout(bookSearchTimer)
  bookSearchResults.value = []
  if (value.trim().length < 3) return
  bookSearchState.value = 'loading'
  bookSearchTimer = setTimeout(() =>
    searchBooks(value.trim(), language.value, activeBook.value?.key, mine),
  300)
})

const matchBooks = text =>
  books.value.filter(b => matches(normalizeForSearch(`${b.name} ${b.arabic_name} ${b.key}`), text))

const bookMatches = computed(() => {
  const found = matchBooks(parseReference(bookQuery.value)?.name ?? bookQuery.value)
  return split.value ? found.filter(b => split.value[b.key]?.size) : found
})

watch([filterTopic, language], async ([topic, lang]) => {
  const mine = ++splitSeq
  split.value = null
  splitError.value = false
  if (!topic) return
  try {
    const [rows, index] = await Promise.all([titles.titlesFor(lang, topic.id), loadBookIndex()])
    if (mine === splitSeq) split.value = splitByBook(rows, index)
  } catch {
    if (mine === splitSeq) splitError.value = true
  }
}, { immediate: true })

const references = computed(() => {
  const ref_ = parseReference(bookQuery.value)
  return ref_ ? matchBooks(ref_.name).map(book => ({ book, number: ref_.number })) : []
})

async function loadCategories() {
  const mine = ++catSeq
  catLoading.value = true
  catError.value = false
  try {
    const data = await hadeethApi.categories(language.value)
    if (mine !== catSeq) return
    categories.value = Array.isArray(data) ? data : (data?.data || [])
  } catch {
    if (mine !== catSeq) return
    categories.value = []
    catError.value = true
  } finally {
    if (mine === catSeq) catLoading.value = false
  }
}

async function loadBooks() {
  if (books.value.length || bookLoading.value) return
  bookLoading.value = true
  bookError.value = false
  try {
    const data = await ummahHadithApi.collections()
    const allow = new Set(UMMAH_STRONG_COLLECTIONS)
    books.value = (data?.collections || []).filter(c => allow.has(c.key))
  } catch {
    bookError.value = true
  } finally {
    bookLoading.value = false
  }
}

onMounted(() => {
  media = window.matchMedia?.('(min-width: 1024px)')
  if (media) {
    wide.value = media.matches
    media.addEventListener('change', onMedia)
  }
  loadCategories()
  loadBooks()
})

watch(language, loadCategories)

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  clearTimeout(bookSearchTimer)
  media?.removeEventListener('change', onMedia)
})
</script>
