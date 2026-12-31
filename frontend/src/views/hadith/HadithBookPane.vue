<!-- Right panel (own screen on phones) for a book: its narrations, or one narration by number. -->
<template>
  <div ref="root" class="scroll-mt-4 space-y-4">
    <header class="hidden lg:block space-y-1">
      <h2 class="text-lg font-semibold leading-snug text-gray-900"><bdi>{{ bookName(book, language) }}</bdi></h2>
      <p v-if="book.total_hadiths" class="text-xs tabular-nums text-gray-500">{{ book.total_hadiths }} {{ t('hadith.narrations') }}</p>
    </header>

    <div class="flex gap-2">
      <HadithSearchInput v-model="wanted" class="min-w-0 flex-1" :label="t('hadith.goToNumber')" />
      <HadithSearchInput v-model="bookSearchQuery" class="min-w-0 flex-1" :label="t('hadith.searchHadith')" />
      <slot name="tools" />
    </div>

    <template v-if="searching">
      <h2 class="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {{ t('hadith.narrationResults') }}
      </h2>
      <p v-if="bookSearchLoading" class="text-sm text-gray-500">{{ t('hadith.searching') }}</p>
      <p v-else-if="bookSearchError" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
      <p v-else-if="!bookSearchResults.length" class="athar-card border-dashed py-12 text-center text-sm text-gray-500">
        {{ t('hadith.noResults') }}
      </p>
      <template v-else>
        <button
          v-for="row in bookSearchResults"
          :key="row.id"
          type="button"
          class="athar-card flex min-h-11 w-full items-center gap-3 text-start hover:border-brand/40"
          @click="emit('open', String(row.hadithnumber))"
        >
          <HadithCard v-bind="bookSearchCardProps(row)" />
        </button>
      </template>
    </template>

    <template v-else>
      <p v-if="number && oneError" class="athar-card border-dashed py-12 text-center text-sm text-gray-500">
        {{ t('hadith.noSuchNarration', { n: number }) }}
      </p>
      <p v-else-if="!number && error" class="text-sm text-red-600">{{ t('hadith.loadError') }}</p>
      <p v-else-if="!number && !loading && !items.length" class="athar-card border-dashed py-12 text-center text-sm text-gray-500">
        {{ t('hadith.empty') }}
      </p>
      <div v-else-if="!shown" class="athar-card h-96 animate-pulse bg-gray-50" />
      <HadithCard
        v-else
        :key="shown.hadithnumber"
        :show-explanation="false"
        v-bind="cardProps(shown)"
        @next="next"
        @prev="prevNumber && show(prevNumber)"
      />

      <HadithPager
        v-if="shown || number"
        :position="position >= 0 && book.total_hadiths ? t('hadith.position', { n: position + 1, total: book.total_hadiths }) : ''"
        :has-prev="Boolean(prevNumber)"
        :has-next="Boolean(nextNumber) || canLoadMore"
        @prev="show(prevNumber)"
        @next="next"
      />
    </template>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ummahHadithApi } from '@/api/ummahHadith'
import HadithCard from './HadithCard.vue'
import HadithPager from './HadithPager.vue'
import HadithSearchInput from './HadithSearchInput.vue'
import { bookContent, extractNarrator } from './hadithContent.js'
import { bookName } from './citations.js'
import { useBookSearch } from './useBookSearch.js'

const props = defineProps({
  book: { type: Object, required: true },
  number: { type: String, default: null },
  language: { type: String, default: 'en' },
})

const emit = defineEmits(['open', 'jump'])

const { t } = useI18n({ useScope: 'global' })

const root = ref(null)
const items = ref([])
const page = ref(1)
const hasMore = ref(false)
const loading = ref(false)
const error = ref(false)
const one = ref(null)
const oneError = ref(false)
const wanted = ref('')
const bookSearchQuery = ref('')
const bookSearchCollection = computed(() => props.book.key)
const { results: bookSearchResults, loading: bookSearchLoading, error: bookSearchError } = useBookSearch({
  collection: bookSearchCollection,
  query: bookSearchQuery,
})
let listSeq = 0
let oneSeq = 0

const searching = computed(() => bookSearchQuery.value.trim().length >= 3)

const listed = number => items.value.findIndex(i => String(i.hadithnumber) === String(number))

// Without a number, the book opens on its first narration.
const shown = computed(() => {
  if (!props.number) return items.value[0] || null
  return items.value[listed(props.number)] || one.value
})
const position = computed(() => (shown.value ? listed(shown.value.hadithnumber) : -1))

function neighbour(step) {
  if (position.value >= 0) {
    const found = items.value[position.value + step]
    // Past the loaded page: the next button fetches more instead of guessing a number.
    return found ? String(found.hadithnumber) : null
  }
  const next = Number(props.number) + step
  return Number.isInteger(next) && next >= 1 && next <= (props.book.total_hadiths || Infinity) ? String(next) : null
}

const prevNumber = computed(() => neighbour(-1))
const nextNumber = computed(() => neighbour(1))
const canLoadMore = computed(() => position.value >= 0 && hasMore.value && !loading.value)

function show(number) {
  emit('open', number)
  nextTick(() => {
    if (root.value?.getBoundingClientRect().top < 0) root.value.scrollIntoView?.({ block: 'start' })
  })
}

async function next() {
  if (nextNumber.value) return show(nextNumber.value)
  const from = position.value
  page.value += 1
  await load({ append: true })
  const found = items.value[from + 1]
  if (found) show(String(found.hadithnumber))
}

// This source gives the hadith number only: no chapter or page.
function cardProps(item) {
  const c = bookContent(item)
  const arabicOnly = props.language === 'ar'
  return {
    reference: t(
      'hadith.bookNumber',
      { book: bookName(props.book, props.language), n: item.hadithnumber },
      { locale: props.language },
    ),
    shareUrl: `${window.location.origin}/hadith?mode=books&book=${props.book.key}&n=${item.hadithnumber}`,
    arabic: c.arabic,
    translation: arabicOnly ? '' : c.translation,
    facts: [
      { label: t('hadith.narratorLabel'), value: arabicOnly ? '' : c.narrator },
      { label: t('hadith.sourceLabel'), value: bookName(props.book, props.language) },
    ].filter(fact => fact.value),
  }
}

function bookSearchCardProps(row) {
  const name = bookName(props.book, props.language)
  return {
    reference: t(
      'hadith.bookNumber',
      { book: name, n: row.hadithnumber },
      { locale: props.language },
    ),
    narrationId: row.id,
    saveTitle: name,
    shareUrl: `${window.location.origin}/hadith?mode=books&book=${props.book.key}&n=${row.hadithnumber}`,
    ...bookContent(row),
    facts: [
      { label: t('hadith.narratorLabel'), value: extractNarrator(row.english) },
      { label: t('hadith.sourceLabel'), value: name },
    ].filter((fact) => fact.value),
  }
}

async function load({ append = false } = {}) {
  const mine = ++listSeq
  loading.value = true
  error.value = false
  try {
    const data = await ummahHadithApi.list({ collection: props.book.key, page: page.value, limit: 20 })
    if (mine !== listSeq) return
    const rows = data?.hadiths || []
    items.value = append ? [...items.value, ...rows] : rows
    const total = Number(data?.total_pages || 0)
    hasMore.value = page.value < total || (!total && rows.length >= 20)
  } catch {
    if (mine !== listSeq) return
    error.value = true
  } finally {
    if (mine === listSeq) loading.value = false
  }
}

// The narration follows the typed number; clearing it returns to the list.
let typing = null
watch(wanted, (value) => {
  clearTimeout(typing)
  const n = value.trim()
  if (n === (props.number || '') || (n && !/^\d+(\.\d+)?$/.test(n))) return
  typing = setTimeout(() => emit('jump', n || null), 400)
})
watch(() => props.number, (number) => {
  if (wanted.value) wanted.value = number || ''
})
onBeforeUnmount(() => clearTimeout(typing))

watch(
  () => props.book.key,
  () => {
    items.value = []
    page.value = 1
    hasMore.value = false
    wanted.value = ''
    load()
  },
  { immediate: true },
)

watch(
  [() => props.book.key, () => props.number],
  async ([key, number]) => {
    const mine = ++oneSeq
    one.value = null
    oneError.value = false
    if (!number) return
    try {
      const row = await ummahHadithApi.one(key, number)
      if (mine !== oneSeq) return
      if (row) one.value = row
      else oneError.value = true
    } catch {
      if (mine === oneSeq) oneError.value = true
    }
  },
  { immediate: true },
)
</script>
