<!-- Right panel (own screen on phones) for a topic: one narration per screen, paged. -->
<template>
  <div ref="root" class="scroll-mt-4">
    <!-- The narration carries the page heading. Without one on screen, this holds its place. -->
    <h1 v-if="loading || error || !current" class="sr-only">{{ title || t('hadith.title') }}</h1>

    <AtharLoader v-if="loading" class="min-h-[300px]" :label="t('hadith.loadingHadith')" />
    <p v-else-if="error" class="px-5 py-8 text-danger lg:px-11">{{ t('hadith.loadError') }}</p>
    <div v-else-if="!current" class="m-5 space-y-4 text-center lg:mx-11">
      <p class="athar-card border-dashed py-12">{{ filter ? t('hadith.noResults') : t('hadith.empty') }}</p>
      <button v-if="filter" type="button" class="athar-btn-secondary" @click="filter = ''">{{ t('hadith.showAll') }}</button>
    </div>
    <HadithCard
      v-else
      v-model:section="section"
      :loading="isLoading(current)"
      :error="errorFor(current)"
      v-bind="cardProps(current)"
      @next="position >= 0 && position < filtered.length - 1 && show(filtered[position + 1].id)"
      @prev="position > 0 && show(filtered[position - 1].id)"
    >
      <template #nav="{ wide }">
        <HadithPager
          v-if="position >= 0"
          :has-prev="position > 0"
          :has-next="position < filtered.length - 1"
          @prev="show(filtered[position - 1].id)"
          @next="show(filtered[position + 1].id)"
        >
          <!-- Phones name the narration here; while filtering, and on wide screens, its place in the list. -->
          <button
            type="button"
            data-testid="hadith-position"
            class="min-h-11 min-w-11 rounded-control px-2 tabular-nums text-heading"
            :aria-label="t('hadith.filterFrom', { position: label(wide) })"
            aria-haspopup="dialog"
            @click="filterBox = true"
          >{{ label(wide) }}</button>
        </HadithPager>
      </template>
    </HadithCard>

    <SheetPanel v-if="filterBox" :title="t('hadith.filterNarrations')" modal @close="filterBox = false">
      <div class="flex">
        <SearchBox v-model="filter" :label="t('hadith.filterNarrations')" autocomplete="off" @keydown.enter.prevent="filterBox = false" />
      </div>
      <p class="tabular-nums" role="status">
        {{ filtered.length ? `${filtered.length} ${t('hadith.narrations')}` : t('hadith.noResults') }}
      </p>
    </SheetPanel>
  </div>
</template>

<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { hadeethApi } from '@/api/hadeeth'
import AtharLoader from '@/components/common/AtharLoader.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
import HadithCard from './HadithCard.vue'
import HadithPager from './HadithPager.vue'
import { citationParts } from './citations.js'
import { topicContent } from './hadithContent.js'
import { createHadithDetails } from './hadithDetails.js'
import { matches } from './hadithSearch.js'
import { recordLast } from './savedHadith.js'
import { loadBookIndex } from './topicBooks.js'

const props = defineProps({
  language: { type: String, required: true },
  languageName: { type: String, required: true },
  categoryId: { type: [String, Number], default: null },
  narrationId: { type: [String, Number], default: null },
  title: { type: String, default: '' },
  titles: { type: Object, required: true },
  // Narration ids to keep, when the topic is narrowed to one book.
  only: { type: Set, default: null },
  preferBook: { type: String, default: '' },
})

const emit = defineEmits(['open'])

const { t } = useI18n({ useScope: 'global' })

const store = reactive(new Map())
const details = createHadithDetails({ fetchOne: (id, lang) => hadeethApi.one(id, lang), store })

const root = ref(null)
const rows = ref([])
const loading = ref(false)
const error = ref(false)
const filter = ref('')
const filterBox = ref(false)
const section = ref('hadith')
let seq = 0

const inScope = computed(() =>
  props.only ? rows.value.filter(r => props.only.has(String(r.id))) : rows.value,
)
const filtered = computed(() =>
  filter.value.trim() ? inScope.value.filter(r => matches(r.key, filter.value)) : inScope.value,
)

const indexOf = id => filtered.value.findIndex(r => String(r.id) === String(id))

// The narration in the URL, otherwise the first of what is listed.
const current = computed(() => {
  if (props.narrationId && (!filter.value.trim() || indexOf(props.narrationId) >= 0)) return String(props.narrationId)
  return filtered.value.length ? String(filtered.value[0].id) : null
})
const position = computed(() => indexOf(current.value))
// Each narration opens on its own text.
watch(current, () => { section.value = 'hadith' })

const label = wide => (wide || filter.value.trim()
  ? t('hadith.position', { n: (position.value + 1).toLocaleString('en-US'), total: filtered.value.length.toLocaleString('en-US') })
  : citation(current.value).reference)

function show(id) {
  emit('open', id)
  nextTick(() => {
    if (root.value?.getBoundingClientRect().top < 0) root.value.scrollIntoView?.({ block: 'start' })
  })
}

// Book, number, volume and page as the source cites them.
const bookIndex = ref(null)
loadBookIndex().then(index => { bookIndex.value = index }).catch(() => {})

const entry = id => store.get(`${props.language}:${id}`)
const isLoading = id => !entry(id) || entry(id).status === 'loading'
const errorFor = id => (entry(id)?.status === 'error' ? t('hadith.loadError') : '')

const citation = id => citationParts(id, bookIndex.value, {
  language: props.language,
  prefer: props.preferBook,
  translate: (key, named) => t(key, named, { locale: props.language }),
})

function cardProps(id) {
  const c = topicContent(entry(id)?.row || null, props.language)
  const language = props.languageName
  const cite = citation(id)
  const row = entry(id)?.row || null
  const origin = `${window.location.origin}/hadith?id=${encodeURIComponent(id)}&lang=${props.language}`
  const arabicOnly = props.language === 'ar'
  const words = arabicOnly ? (Array.isArray(row?.words_meanings) ? row.words_meanings : []) : []
  return {
    reference: cite.reference,
    heading: String(row?.title || '').trim(),
    titled: true,
    grade: c?.grade || '',
    attribution: c?.source || '',
    sourceRef: cite.reference,
    paged: position.value >= 0,
    narrationId: id,
    saveTitle: row?.title || cite.reference,
    shareUrl: origin,
    creditUrl: `https://hadeethenc.com/${props.language === 'sw' ? 'en' : props.language}/browse/hadith/${encodeURIComponent(id)}`,
    bookmarkable: true,
    arabic: c?.arabic || '',
    translation: c?.translation || '',
    translationNote: c?.translationMissing ? t('hadith.noTranslation', { language }) : '',
    benefits: Array.isArray(row?.hints) ? row.hints.filter(Boolean) : [],
    explanation: c?.explanation || '',
    explanationNote: c?.explanationMissing ? t('hadith.noExplanation', { language }) : '',
    words,
    alsoBooks: cite.alsoBooks,
  }
}

async function loadRows() {
  const mine = ++seq
  rows.value = []
  error.value = false
  loading.value = Boolean(props.categoryId)
  if (!props.categoryId) return
  try {
    const list = await props.titles.titlesFor(props.language, props.categoryId)
    if (mine === seq) rows.value = list
  } catch {
    if (mine === seq) error.value = true
  } finally {
    if (mine === seq) loading.value = false
  }
}

watch(
  [() => props.categoryId, () => props.language],
  () => {
    details.cancelPending()
    filter.value = ''
    filterBox.value = false
    loadRows()
  },
  { immediate: true },
)

// Fetch what is on screen, and the next one so paging is instant.
watch(
  [current, () => props.language],
  async ([id, lang]) => {
    if (!id) return
    recordLast({ id, title: props.title || '' })
    await details.ensure(lang, id)
    const arabic = topicContent(store.get(`${lang}:${id}`)?.row || null, lang)?.arabic
    if (arabic && id === current.value) recordLast({ id, title: props.title || '', arabic })
    const next = filtered.value[position.value + 1]?.id
    if (next && lang === props.language) details.ensure(lang, String(next))
  },
  { immediate: true },
)
</script>
