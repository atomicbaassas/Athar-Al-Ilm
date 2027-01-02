<!--
  The books or topics in a sheet over the reader on phones, from the name on its bar: another one opens
  without leaving the reader. The search also takes a book and number, such as "Bukhari 52".
-->
<template>
  <SheetPanel modal :title="t(mode === 'books' ? 'hadith.modeBooks' : 'hadith.modeTopics')" @close="emit('close')">
    <div ref="root" class="min-h-[70dvh]">
      <!-- The search stays in view while the list scrolls. -->
      <div class="sticky top-0 z-10 flex min-w-0 gap-3 bg-page pb-3 pt-2 lg:bg-panel">
        <SearchBox v-model="text" :label="t('hadith.searchList')" autocomplete="off" @keydown.enter="references.length && emit('reference', references[0])" />
        <FilterSheet :groups="groups" />
      </div>

      <template v-if="mode === 'books'">
        <ul v-if="references.length" class="mb-4 flex flex-wrap gap-2.5">
          <li v-for="item in references" :key="item.book.key">
            <button type="button" class="athar-btn-secondary" @click="emit('reference', item)">
              {{ t('hadith.openReference', { book: bookName(item.book, language), n: item.number }) }}
            </button>
          </li>
        </ul>
        <ul v-if="shownBooks.length" class="border-t border-divider">
          <li v-for="book in shownBooks" :key="book.key" class="border-b border-divider">
            <HadithBookRow :book="book" :language="language" :count="counts[book.key]" :selected="book.key === activeId" @select="key => emit('select', key)" />
          </li>
        </ul>
      </template>
      <HadithTopicList v-else-if="shownTopics.length" :topics="shownTopics" :active-id="activeId" @select="id => emit('select', id)" />

      <p v-if="!(mode === 'books' ? shownBooks : shownTopics).length && !references.length" class="py-4">{{ t('hadith.noResults') }}</p>
    </div>
  </SheetPanel>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import FilterSheet from '@/components/common/FilterSheet.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
import HadithBookRow from './HadithBookRow.vue'
import HadithTopicList from './HadithTopicList.vue'
import { bookName } from './citations.js'
import { matchBooks, matches, normalizeForSearch, parseReference } from './hadithSearch.js'

const props = defineProps({
  mode: { type: String, required: true },
  books: { type: Array, default: () => [] },
  // Narrations per book, already narrowed by the topic filter.
  counts: { type: Object, default: () => ({}) },
  topics: { type: Array, default: () => [] },
  // The open book's key or topic's id.
  activeId: { type: [String, Number], default: null },
  language: { type: String, default: 'en' },
  groups: { type: Array, default: () => [] },
})
const emit = defineEmits(['select', 'reference', 'close'])

const { t } = useI18n({ useScope: 'global' })
const root = ref(null)
const text = ref('')

const typed = computed(() => (props.mode === 'books' ? parseReference(text.value) : null))
const references = computed(() => (typed.value
  ? matchBooks(props.books, typed.value.name).map(book => ({ book, number: typed.value.number }))
  : []))
const shownBooks = computed(() => matchBooks(props.books, typed.value?.name ?? text.value))
const shownTopics = computed(() => props.topics.filter(topic => matches(normalizeForSearch(topic.title), text.value)))

// The sheet opens on what is being read.
onMounted(() => root.value.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'center' }))
</script>
