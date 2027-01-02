<!-- Right panel (own screen on phones) for a book: its narrations, or one narration by number. -->
<template>
  <div ref="root" class="scroll-mt-4">
    <HadithCard
      :show-explanation="false"
      v-bind="shown ? cardProps(shown) : { reference: heading, loading: !problem, error: problem }"
      :position="position >= 0 && book.total_hadiths ? t('hadith.position', { n: (position + 1).toLocaleString('en-US'), total: book.total_hadiths.toLocaleString('en-US') }) : ''"
      @next="next"
      @prev="prevNumber && show(prevNumber)"
    >
      <template #nav>
        <HadithPager
          v-if="shown || number"
          :has-prev="Boolean(prevNumber)"
          :has-next="Boolean(nextNumber) || canLoadMore"
          @prev="show(prevNumber)"
          @next="next"
        />
      </template>
      <template #extra>
        <div class="flex w-40">
          <SearchBox v-model="wanted" :label="t('hadith.goToNumber')" inputmode="numeric" autocomplete="off" />
        </div>
      </template>
    </HadithCard>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ummahHadithApi } from '@/api/ummahHadith'
import HadithCard from './HadithCard.vue'
import HadithPager from './HadithPager.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import { bookContent } from './hadithContent.js'
import { bookName } from './citations.js'
import { bookSavedId, recordLast } from './savedHadith.js'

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
let listSeq = 0
let oneSeq = 0

const listed = number => items.value.findIndex(i => String(i.hadithnumber) === String(number))

// Without a number, the book opens on its first narration.
const shown = computed(() => {
  if (!props.number) return items.value[0] || null
  return items.value[listed(props.number)] || one.value
})
const position = computed(() => (shown.value ? listed(shown.value.hadithnumber) : -1))
// What the card says while there is no narration to show.
const problem = computed(() => {
  if (props.number) return oneError.value ? t('hadith.noSuchNarration', { n: props.number }) : ''
  if (error.value) return t('hadith.loadError')
  return loading.value ? '' : t('hadith.empty')
})
const heading = computed(() => (props.number
  ? t('hadith.bookNumber', { book: bookName(props.book, props.language), n: props.number }, { locale: props.language })
  : bookName(props.book, props.language)))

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
  const reference = t(
    'hadith.bookNumber',
    { book: bookName(props.book, props.language), n: item.hadithnumber },
    { locale: props.language },
  )
  return {
    reference,
    narrationId: bookSavedId(props.book.key, item.hadithnumber),
    saveTitle: reference,
    bookmarkable: true,
    shareUrl: `${window.location.origin}/hadith?mode=books&book=${props.book.key}&n=${item.hadithnumber}`,
    arabic: c.arabic,
    translation: arabicOnly ? '' : c.translation,
    facts: [
      { label: t('hadith.narratorLabel'), value: arabicOnly ? '' : c.narrator },
      { label: t('hadith.sourceLabel'), value: bookName(props.book, props.language) },
    ].filter(fact => fact.value),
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

// For Continue reading. Only a narration that has arrived, under the name in the reading language.
watch(() => shown.value?.hadithnumber, (number) => {
  if (number == null) return
  const card = cardProps(shown.value)
  recordLast({ id: card.narrationId, title: card.reference, arabic: card.arabic })
}, { immediate: true })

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
