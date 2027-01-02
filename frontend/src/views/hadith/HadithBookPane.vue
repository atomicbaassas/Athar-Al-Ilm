<!-- Right panel (own screen on phones) for a book: its narrations, or one narration by number. -->
<template>
  <div ref="root" class="scroll-mt-4">
    <HadithCard
      v-bind="shown ? cardProps(shown) : { reference: heading, loading: !problem, error: problem }"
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
        >
          <button
            type="button"
            data-testid="hadith-position"
            class="min-h-11 min-w-11 rounded-control px-2 tabular-nums text-heading"
            :aria-label="t('hadith.goToFrom', { position: where })"
            aria-haspopup="dialog"
            @click="openNumberBox"
          >{{ where }}</button>
        </HadithPager>
      </template>
    </HadithCard>

    <SheetPanel v-if="numberBox" :title="t('hadith.goTo')" modal @close="numberBox = false">
      <form class="space-y-3" novalidate @submit.prevent="go">
        <label class="block">
          <span class="mb-2 block text-sm font-medium text-heading">{{ t('hadith.goToNumber') }}</span>
          <input
            v-model="wanted"
            class="athar-control"
            inputmode="numeric"
            autocomplete="off"
            :aria-invalid="refused ? 'true' : undefined"
          >
        </label>
        <p v-if="refused" role="alert" class="text-danger">{{ refused }}</p>
        <button type="submit" class="athar-btn-primary w-full">{{ t('hadith.open') }}</button>
      </form>
    </SheetPanel>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { ummahHadithApi } from '@/api/ummahHadith'
import HadithCard from './HadithCard.vue'
import HadithPager from './HadithPager.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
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
const numberBox = ref(false)
const refused = ref('')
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

const total = computed(() => Number(props.book.total_hadiths) || 0)
// "1 of 7,580" for a listed narration; one fetched by its number has no known place.
const where = computed(() => (position.value >= 0 && total.value
  ? t('hadith.position', { n: (position.value + 1).toLocaleString('en-US'), total: total.value.toLocaleString('en-US') })
  : t('hadith.numberShort', { n: shown.value?.hadithnumber ?? props.number })))

function openNumberBox() {
  wanted.value = ''
  refused.value = ''
  numberBox.value = true
}

async function go() {
  const n = wanted.value.trim()
  refused.value = ''
  if (!/^\d+(\.\d+)?$/.test(n) || Number(n) < 1) {
    refused.value = t('hadith.numberOnly')
    return
  }
  // Some books are numbered past their count (Sahih Muslim has 7,360 hadiths and a no. 7563),
  // so only the source can say that a number beyond it does not exist.
  if (total.value && Number(n) > total.value) {
    const key = props.book.key
    const row = await ummahHadithApi.one(key, n).catch(() => null)
    if (!numberBox.value || props.book.key !== key || wanted.value.trim() !== n) return
    if (!row) {
      refused.value = t('hadith.noSuchNarration', { n })
      return
    }
  }
  numberBox.value = false
  emit('jump', n)
}

function neighbour(step) {
  if (position.value >= 0) {
    const found = items.value[position.value + step]
    // Past the loaded page: the next button fetches more instead of guessing a number.
    return found ? String(found.hadithnumber) : null
  }
  const next = Number(props.number) + step
  if (!Number.isInteger(next) || next < 1) return null
  // Numbering can run past the count, so the book ends at the first number the source does not have.
  return step > 0 && oneError.value && next > total.value ? null : String(next)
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
    heading: t('hadith.numberHeading', { n: item.hadithnumber }, { locale: props.language }),
    grade: c.grade,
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

watch(
  () => props.book.key,
  () => {
    items.value = []
    page.value = 1
    hasMore.value = false
    numberBox.value = false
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
