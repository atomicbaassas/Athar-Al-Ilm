<template>
  <!--
    Pattern 8: Split Pane. From 1024px: the shelf, then the list beside the reader.
    Below it: the shelf or a list, then each opened item as its own screen.
  -->
  <PageHeader v-if="showBand" class="hadith-band" :title="t('hadith.title')">
    <template #meta>
      <div v-if="!savedOpen" class="mt-3 flex gap-3 lg:mt-0 lg:flex-[0_1_620px]">
        <SearchBox
          v-model="search"
          :label="t(wide ? 'hadith.searchEvery' : 'hadith.searchHadith')"
          autocomplete="off"
          enterkeyhint="search"
        />
        <FilterSheet :groups="filterGroups" />
      </div>
    </template>
    <template v-if="!wide" #tabs>
      <div class="flex gap-7" role="group" :aria-label="t('hadith.sections')">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="min-h-12 min-w-11 border-b-[3px] px-0.5 focus-visible:[outline-offset:-3px]"
          :class="tab.value === section ? 'border-highlight font-semibold text-white' : 'border-transparent text-on-band'"
          :aria-pressed="tab.value === section ? 'true' : 'false'"
          @click="chooseSection(tab.value)"
        >{{ tab.label }}</button>
      </div>
    </template>
  </PageHeader>

  <PageShell width="list" :class="showBand ? '!pt-4 lg:!pt-8' : '!max-w-none !p-0'" :style="{ '--hadith-lift': lift }">
    <ul v-if="mode === 'books' && references.length" role="list" class="mb-4 flex flex-wrap gap-2.5" :class="showBand ? '' : 'p-5 pb-0'">
      <li v-for="ref_ in references" :key="ref_.book.key">
        <button type="button" class="athar-btn-secondary" @click="openReference(ref_)">
          {{ t('hadith.openReference', { book: bookName(ref_.book, language), n: ref_.number }) }}
        </button>
      </li>
    </ul>

    <div :class="side ? 'flex min-h-[calc(100dvh-4.5rem)] items-stretch' : ''">
      <!-- The shelf and lists; on wide screens, also the column beside the reader. -->
      <aside
        class="min-w-0 lg:block"
        :class="[detailOpen || showResults ? 'hidden' : '', side ? 'w-[290px] shrink-0 border-e border-divider py-5 pe-4 ps-6 xl:w-[312px]' : '', desktopHome && showResults ? 'lg:!hidden' : '']"
        :role="side ? undefined : 'none'"
        :aria-label="side ? t(mode === 'topics' ? 'hadith.categories' : 'hadith.books') : undefined"
      >
        <div v-if="side" class="mb-3 flex items-center gap-3">
          <p v-if="savedOpen" class="min-w-0 flex-1 text-xl font-medium text-heading">{{ t('hadith.saved') }}</p>
          <SearchBox
            v-else
            v-model="search"
            :label="t(mode === 'books' && query.book ? 'hadith.searchInBook' : 'hadith.searchHadith')"
            autocomplete="off"
            enterkeyhint="search"
          />
          <FilterSheet :groups="filterGroups" />
        </div>

        <button
          v-if="!wide && lastViewed"
          type="button"
          class="mb-4 flex min-h-14 w-full items-center gap-3 rounded-card border border-divider bg-card px-3.5 py-2 text-start font-medium text-heading"
          @click="continueReading"
        >
          <span class="line-clamp-2 min-w-0 flex-1" dir="auto">{{ t('hadith.continueNamed', { name: lastName }) }}</span>
          <i class="pi pi-chevron-right text-sm rtl:rotate-180" aria-hidden="true" />
        </button>

        <section v-if="mode === 'books' && !(side && savedOpen)">
          <h2 v-if="desktopHome" class="mb-4 text-2xl font-medium text-heading">{{ t('hadith.modeBooks') }}</h2>
          <p v-if="filterTopic" class="mb-4 font-medium text-heading" dir="auto">{{ filterTopic.title }}</p>
          <AtharLoader v-if="bookLoading" class="min-h-[420px]" :label="t('hadith.loadingHadith')" />
          <p v-else-if="bookError" class="text-danger">{{ t('hadith.loadError') }}</p>
          <template v-else>
            <p v-if="filterTopic && splitError" class="text-danger">{{ t('hadith.loadError') }}</p>
            <template v-else>
              <p v-if="filterTopic && !split" role="status" class="mb-3">{{ t('hadith.searching') }}</p>
              <template v-if="bookMatches.length">
                <ul v-if="side" v-dock="'hadithSpines'" role="list" class="border-t border-rule">
                  <li v-for="book in bookMatches" :key="book.key" class="dock-item border-b border-divider">
                    <HadithBookRow
                      :book="book"
                      :language="language"
                      :count="split ? split[book.key].size : null"
                      :selected="activeBook?.key === book.key"
                      @select="openBook"
                    />
                  </li>
                </ul>
                <HadithShelfGrid v-else :books="bookMatches" :counts="counts" :language="language" @select="openBook" />
              </template>
              <p v-else-if="!references.length">{{ t('hadith.noResults') }}</p>
              <p v-if="filterTopic" class="mt-3 text-sm">{{ t('hadith.topicCountNote') }}</p>
            </template>
          </template>
        </section>

        <div :class="desktopHome ? 'mt-10 flex flex-wrap items-start gap-x-16 gap-y-8' : 'contents'">
          <section v-if="(mode === 'topics' && !(side && savedOpen)) || desktopHome" :class="desktopHome ? 'min-w-0 flex-[2_1_480px]' : ''">
            <h2 v-if="desktopHome" class="mb-1 text-2xl font-medium text-heading">{{ t('hadith.modeTopics') }}</h2>
            <AtharLoader v-if="catLoading" class="min-h-[430px]" :label="t('hadith.loadingHadith')" />
            <p v-else-if="catError" class="text-danger">{{ t('hadith.loadError') }}</p>
            <template v-else>
              <HadithTopicList
                v-if="desktopHome ? topCategories.length : topicMatches.length"
                :class="desktopHome ? 'grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-x-10' : ''"
                :plain="wide"
                :topics="desktopHome ? topCategories : topicMatches"
                :active-id="activeCategory?.id"
                @select="id => go({ cat: String(id) })"
              />

              <section v-if="mode === 'topics' && searching" class="mt-4 space-y-2" aria-live="polite">
                <h3 class="font-medium text-heading">{{ t('hadith.narrationResults') }}</h3>
                <p v-if="searchState === 'loading'">{{ t('hadith.searching') }}</p>
                <p v-else-if="searchState === 'error'" class="text-danger">{{ t('hadith.loadError') }}</p>
                <p v-else-if="!results.length">{{ t('hadith.noResults') }}</p>
                <template v-else>
                  <p v-if="results.length > MAX_RESULTS" class="text-sm">
                    {{ t('hadith.searchMore', { shown: MAX_RESULTS, total: results.length }) }}
                  </p>
                  <ul role="list" class="border-t border-heading">
                    <li v-for="row in results.slice(0, MAX_RESULTS)" :key="row.id" class="border-b border-divider">
                      <button
                        type="button"
                        class="min-h-[60px] w-full px-3.5 py-3 text-start"
                        :class="String(row.id) === narrationId ? 'bg-panel' : ''"
                        dir="auto"
                        @click="go({ id: String(row.id) })"
                      >
                        <span class="line-clamp-2 font-medium text-heading">{{ row.title }}</span>
                        <span v-if="row.excerpt" class="mt-1 block text-sm">
                          <template v-for="(part, i) in row.excerpt" :key="i">
                            <mark v-if="part.hit" class="rounded-control bg-highlight text-on-highlight">{{ part.text }}</mark>
                            <template v-else>{{ part.text }}</template>
                          </template>
                        </span>
                      </button>
                    </li>
                  </ul>
                </template>
              </section>
            </template>
          </section>

          <section v-if="desktopHome && lastViewed" class="athar-card min-w-0 flex-[1_1_320px]">
            <h2 class="text-2xl font-medium text-heading">{{ t('hadith.continueReading') }}</h2>
            <p class="mt-1" dir="auto">{{ lastName }}</p>
            <p v-if="lastViewed.arabic" dir="rtl" lang="ar" class="mt-3 line-clamp-2 font-arabic text-3xl leading-[2] text-heading">{{ lastViewed.arabic }}</p>
            <button type="button" class="athar-btn-main mt-4" @click="continueReading">{{ t('hadith.continueButton') }}</button>
          </section>
        </div>
      </aside>

      <!-- Reader: beside the list on wide screens, its own screen on phones -->
      <section
        class="reader min-w-0"
        :class="[detailOpen || showResults ? '' : 'hidden', side ? 'flex-1 lg:block' : '', desktopHome && showResults ? 'mx-auto max-w-[820px]' : '']"
      >
        <!-- Results have no narration on screen to carry the page heading. -->
        <h1 v-if="showResults && !showBand" class="sr-only">{{ t('hadith.title') }}</h1>
        <div v-if="showResults" aria-live="polite" :class="showBand ? '' : 'p-5 lg:px-11 lg:py-8'">
          <AtharLoader v-if="bookSearchState === 'loading'" :label="t('hadith.searching')" />
          <p v-else-if="bookSearchState === 'error'" class="text-danger">{{ t('hadith.loadError') }}</p>
          <ul v-else-if="bookSearchResults.length" role="list" class="flex flex-col gap-10">
            <li v-for="row in bookSearchResults" :key="row.id">
              <HadithCard v-bind="bookSearchCardProps(row)">
                <template #nav>
                  <button type="button" class="athar-btn-primary" @click="go({ mode: 'books', book: row.collection, n: row.hadithnumber })">
                    {{ t('hadith.open') }}
                  </button>
                </template>
              </HadithCard>
            </li>
          </ul>
          <p v-else>{{ t('hadith.noBookSearchResults') }}</p>
        </div>
        <div v-else-if="savedOpen && !query.id" :class="showBand ? '' : 'p-5 lg:px-11 lg:py-8'">
          <h1 v-if="!showBand" class="mb-3 text-2xl font-medium text-heading">{{ t('hadith.savedTitle') }}</h1>
          <p v-if="savedError" role="alert" class="mb-3 text-danger">{{ t('hadith.saveFailed') }}</p>
          <p v-if="!savedList.length" class="athar-card border-dashed py-12 text-center">{{ t('hadith.savedEmpty') }}</p>
          <ul v-else role="list" class="border-t border-heading">
            <li v-for="row in savedList" :key="row.id" class="border-b border-divider">
              <button
                type="button"
                class="flex min-h-[60px] w-full items-center px-3.5 py-2 text-start font-medium text-heading"
                @click="go(savedRoute(row.id).query)"
              >
                <span class="line-clamp-2" dir="auto">{{ row.title || t('hadith.encyclopediaNumber', { n: row.id }) }}</span>
              </button>
            </li>
          </ul>
        </div>
        <HadithTopicPane
          v-else-if="mode === 'topics' && (activeCategory || narrationId || query.id)"
          :language="language"
          :language-name="languageName"
          :category-id="activeCategory?.id ?? null"
          :narration-id="narrationId || query.id ? String(query.id) : null"
          :title="activeCategory?.title"
          :titles="titles"
          @open="id => go({ cat: activeCategory && String(activeCategory.id), id: String(id) }, { replace: true })"
        />
        <HadithTopicPane
          v-else-if="mode === 'books' && activeBook && filterTopic && split"
          :key="activeBook.key"
          :language="language"
          :language-name="languageName"
          :category-id="filterTopic.id"
          :narration-id="narrationId"
          :title="`${bookName(activeBook, language)} · ${filterTopic.title}`"
          :prefer-book="activeBook.key"
          :titles="titles"
          :only="split[activeBook.key]"
          @open="id => go({ mode: 'books', book: activeBook.key, topic: query.topic, id: String(id) }, { replace: true })"
        />
        <HadithBookPane
          v-else-if="mode === 'books' && activeBook && !query.topic"
          :book="activeBook"
          :language="language"
          :number="query.n ? String(query.n) : null"
          @open="n => go({ mode: 'books', book: activeBook.key, n: String(n) }, { replace: true })"
          @jump="jumpTo"
        />
        <!-- An opened link whose book or topic has not arrived, or does not exist. -->
        <div v-else-if="!showBand" class="p-5 lg:px-11 lg:py-8">
          <h1 class="sr-only">{{ t('hadith.title') }}</h1>
          <AtharLoader v-if="bookLoading || catLoading || (filterTopic && !split && !splitError)" class="min-h-[300px]" :label="t('hadith.loadingHadith')" />
          <template v-else>
            <p class="mb-4">{{ t(bookError || catError || splitError ? 'hadith.loadError' : 'hadith.empty') }}</p>
            <button type="button" class="athar-btn-secondary" @click="chooseFromList">{{ t(mode === 'books' ? 'hadith.modeBooks' : 'hadith.modeTopics') }}</button>
          </template>
        </div>
      </section>
    </div>

    <HadithChooser
      v-if="choosing && !wide"
      :mode="mode"
      :books="split ? books.filter(b => split[b.key]?.size) : books"
      :counts="counts"
      :topics="topCategories"
      :active-id="mode === 'books' ? activeBook?.key : activeCategory?.id"
      :language="language"
      :groups="[topicGroup]"
      @select="switchTo"
      @reference="switchReference"
      @close="choosing = false"
    />
  </PageShell>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue'
import { getActivePinia } from 'pinia'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import PageShell from '@/components/common/PageShell.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import { usePlayerStore } from '@/stores/player'
import SearchBox from '@/components/common/SearchBox.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import HadithCard from './HadithCard.vue'
import { hadeethApi } from '@/api/hadeeth'
import { UMMAH_STRONG_COLLECTIONS, ummahHadithApi } from '@/api/ummahHadith'
import HadithTopicList from './HadithTopicList.vue'
import HadithTopicPane from './HadithTopicPane.vue'
import HadithBookRow from './HadithBookRow.vue'
import HadithChooser from './HadithChooser.vue'
import HadithBookPane from './HadithBookPane.vue'
import HadithShelfGrid from './HadithShelfGrid.vue'
import FilterSheet from '@/components/common/FilterSheet.vue'
import { bookName } from './citations.js'
import { bookContent } from './hadithContent.js'
import { useWide } from './wide.js'
import { bookSavedId, lastViewed, savedError, savedList, savedRoute, syncSaved } from './savedHadith.js'
import { loadBookIndex, splitByBook } from './topicBooks.js'
import { createTitleIndex, excerpt, isArabic, matchBooks, matches, normalizeForSearch, parseReference, queryVariants } from './hadithSearch.js'

const LANGUAGES = [
  { code: 'en', native: 'English' },
  { code: 'ar', native: 'العربية' },
  { code: 'sw', native: 'Kiswahili' },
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
  savedOpen.value || (mode.value === 'books' ? Boolean(query.value.book) : Boolean(query.value.cat || query.value.id)),
)
// Wide screens put a list beside the reader, except on the first screen: the shelf.
const side = computed(() => wide.value
  && (savedOpen.value || mode.value === 'topics' || Boolean(query.value.book || query.value.n)))
const desktopHome = computed(() => wide.value && !side.value)
// The title band, with search and the three sections, is for the screens that list things.
const showBand = computed(() => (wide.value
  ? desktopHome.value
  : !detailOpen.value || (savedOpen.value && !query.value.id)))

const section = computed(() => (savedOpen.value ? 'saved' : mode.value))
const tabs = computed(() => [
  { value: 'books', label: t('hadith.modeBooks') },
  { value: 'topics', label: t('hadith.modeTopics') },
  { value: 'saved', label: t('hadith.saved') },
])
function chooseSection(value) {
  if (value === 'saved') go({ saved: '1' }, { replace: true })
  else go({ mode: value })
}

const openBook = key => go({ mode: 'books', book: key, topic: query.value.topic })

const lastName = computed(() => lastViewed.value
  && (lastViewed.value.title || t('hadith.encyclopediaNumber', { n: lastViewed.value.id })))
const continueReading = () => go(savedRoute(lastViewed.value.id).query)

function go({ mode: nextMode, ...rest }, { replace = false } = {}) {
  const next = { ...rest }
  if (nextMode === 'books') next.mode = 'books'
  else if (nextMode === 'topics' && !next.cat && !next.id) next.mode = 'topics'
  if (query.value.lang) next.lang = query.value.lang
  for (const key of Object.keys(next)) if (!next[key]) delete next[key]
  router[replace ? 'replace' : 'push']({ query: next })
}

// The topic filter belongs to the books. In the reader's sheet it changes the page already open.
const topicGroup = computed(() => ({
  label: t('hadith.categories'),
  model: computed({
    get: () => (filterTopic.value ? String(filterTopic.value.id) : ''),
    set: (id) => go({ mode: 'books', book: query.value.book, topic: id || null }, { replace: choosing.value }),
  }),
  off: '',
  options: section.value === 'books'
    ? [{ value: '', label: t('hadith.allTopics') }, ...topCategories.value.map((topic) => ({ value: String(topic.id), label: topic.title }))]
    : [],
}))

// Phones have the sections as tabs on the band.
const filterGroups = computed(() => [
  {
    label: t('hadith.sections'),
    model: computed({ get: () => section.value, set: chooseSection }),
    off: 'books',
    options: wide.value ? tabs.value : [],
  },
  topicGroup.value,
])

// Typing a number updates one history entry instead of adding one per digit.
function jumpTo(n) {
  go({ mode: 'books', book: activeBook.value.key, ...(n ? { n } : {}) }, { replace: Boolean(query.value.n) })
}

function setLanguage(code) {
  router.replace({ query: { ...query.value, lang: code } })
}

// Wide screens open the first topic, or the numbered narration of the first book, so the reader is never empty.
const wide = useWide()
// A lesson still playing keeps its bar above the phone bar: the reader's buttons go above that.
const player = getActivePinia() ? usePlayerStore() : null
const lift = computed(() => (player?.hasItem ? '7rem' : '0px'))

const categories = ref([])
const catLoading = ref(true)
const catError = ref(false)
const books = ref([])
const bookLoading = ref(true)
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
  return wide.value && query.value.n ? books.value[0] || null : null
})

const counts = computed(() => Object.fromEntries(books.value.map(book => [
  book.key,
  filterTopic.value ? split.value?.[book.key]?.size ?? null : book.total_hadiths ?? null,
])))

// What the bar above a narration is called on phones.
const readerName = computed(() => {
  if (mode.value === 'books' && activeBook.value) {
    const name = bookName(activeBook.value, language.value)
    return filterTopic.value ? `${name} · ${filterTopic.value.title}` : name
  }
  return activeCategory.value?.title || t('hadith.modeTopics')
})
const chooseFromList = () => go({ mode: mode.value, topic: mode.value === 'books' ? query.value.topic : null })

// Back to the list the reader came from; one reached by a link, or left in another language or topic, is a new screen.
function backToList() {
  const back = router.options.history.state?.back
  const from = typeof back === 'string' ? router.resolve(back) : null
  const isList = from?.path === route.path && !['book', 'cat', 'id'].some(key => from.query[key])
  const same = isList && ['lang', 'topic'].every(key => (from.query[key] || '') === (query.value[key] || ''))
  if (same) router.back()
  else chooseFromList()
}

// The sheet on the name changes the book or topic in place, so Back still leads to the list.
const choosing = ref(false)
function switchTo(id) {
  choosing.value = false
  if (mode.value === 'books') {
    if (id !== activeBook.value?.key) go({ mode: 'books', book: id, topic: query.value.topic }, { replace: true })
  } else if (String(id) !== String(activeCategory.value?.id)) go({ cat: String(id) }, { replace: true })
}
function switchReference({ book, number }) {
  choosing.value = false
  go({ mode: 'books', book: book.key, n: number }, { replace: true })
}

const settingsOpen = ref(false)
// Leaving the narration for a list closes the sheets with it.
watch(showBand, (listing) => { if (listing) settingsOpen.value = choosing.value = false })
provide('hadithReader', reactive({
  name: readerName,
  language,
  languages: LANGUAGES,
  settingsOpen,
  back: backToList,
  choose: () => { choosing.value = true },
  setLanguage,
}))

const topicQuery = ref('')
const bookQuery = ref('')
// The one search field: it filters and searches whichever view is open.
const search = computed({
  get: () => (mode.value === 'topics' ? topicQuery.value : bookQuery.value),
  set: (value) => {
    if (mode.value === 'topics') topicQuery.value = value
    else bookQuery.value = value
  },
})
// Where the words were typed: results give way once a book or number is opened, and return on Back.
const searchedAt = ref({})
const bookSearchResults = ref([])
const bookSearchState = ref('ready')
let bookSearchSeq = 0
let bookSearchTimer = null
const results = ref([])
const searchState = ref('ready')
let searchSeq = 0

const searching = computed(() => topicQuery.value.trim().length >= 3)
const bookSearching = computed(() => !filterTopic.value && bookQuery.value.trim().length >= 3)
const showResults = computed(() => mode.value === 'books' && !savedOpen.value && bookSearching.value
  && query.value.book === searchedAt.value.book && query.value.n === searchedAt.value.n)

const topicMatches = computed(() =>
  topCategories.value.filter(c => matches(normalizeForSearch(c.title), topicQuery.value)),
)

let searchTimer = null

async function searchTopics(text, lang, topics, mine) {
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
  try {
    const data = await ummahHadithApi.search({
      collection: collectionKey || undefined,
      q: text.trim(),
      limit: 50,
    })
    if (mine !== bookSearchSeq) return
    bookSearchResults.value = (data?.hadiths || []).map((row) => ({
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
  const reference = t(
    'hadith.bookNumber',
    { book: bookName(book, language.value), n: row.hadithnumber },
    { locale: language.value },
  )
  return {
    reference,
    narrationId: bookSavedId(row.collection, row.hadithnumber),
    saveTitle: reference,
    bookmarkable: true,
    shareUrl: `${window.location.origin}/hadith?mode=books&book=${row.collection}&n=${row.hadithnumber}`,
    arabic: row.arabic || '',
    translation: language.value === 'ar' ? '' : row.translation,
    facts: [
      { label: t('hadith.sourceLabel'), value: bookName(book, language.value) },
    ],
    grade: bookContent(row).grade,
    listed: true,
  }
}

watch([topicQuery, language, topCategories], ([text, lang, topics]) => {
  const mine = ++searchSeq
  clearTimeout(searchTimer)
  results.value = []
  if (text.trim().length < 3 || !topics.length) return
  searchState.value = 'loading'
  searchTimer = setTimeout(() => searchTopics(text.trim(), lang, topics, mine), 300)
})

watch(bookQuery, (value) => {
  searchedAt.value = { book: query.value.book, n: query.value.n }
  const mine = ++bookSearchSeq
  clearTimeout(bookSearchTimer)
  bookSearchResults.value = []
  if (value.trim().length < 3) return
  bookSearchState.value = 'loading'
  bookSearchTimer = setTimeout(() =>
    searchBooks(value.trim(), language.value, query.value.book, mine),
  300)
})


const bookMatches = computed(() => {
  let found = matchBooks(books.value, parseReference(bookQuery.value)?.name ?? bookQuery.value)
  // Words from a narration match no book name: keep the books listed.
  if (!found.length && bookSearching.value) found = books.value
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
  return ref_ ? matchBooks(books.value, ref_.name).map(book => ({ book, number: ref_.number })) : []
})

function openReference({ book, number }) {
  bookQuery.value = ''
  go({ mode: 'books', book: book.key, n: number })
}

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
  bookLoading.value = true
  bookError.value = false
  try {
    const data = await ummahHadithApi.collections()
    const found = data?.collections || []
    books.value = UMMAH_STRONG_COLLECTIONS.map(key => found.find(c => c.key === key)).filter(Boolean)
  } catch {
    bookError.value = true
  } finally {
    bookLoading.value = false
  }
}

onMounted(() => {
  syncSaved()
  loadCategories()
  loadBooks()
  if (query.value.q) search.value = String(query.value.q)
})

watch(language, loadCategories)

onBeforeUnmount(() => {
  clearTimeout(searchTimer)
  clearTimeout(bookSearchTimer)
})
</script>

<style scoped>
.hadith-band :deep(.title-band) { padding-top: 14px; padding-bottom: 0; }
@media (min-width: 1024px) {
  /* One row: the title, then search. */
  .hadith-band :deep(.title-band) {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 48px;
    min-height: 0;
    padding-block: 30px;
  }
  .hadith-band :deep(.title-band > div:last-child) { flex: 0 1 620px; }
}
</style>
