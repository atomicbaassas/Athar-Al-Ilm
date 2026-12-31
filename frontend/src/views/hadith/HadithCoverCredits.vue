<!-- Attribution for the book covers: who made each image and under which licence. -->
<template>
  <details class="group text-sm text-gray-600">
    <summary
      class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold text-brand [&::-webkit-details-marker]:hidden"
    >
      {{ t('hadith.coverCreditsTitle') }}
      <ChevronDown class="w-3.5 h-3.5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
    </summary>
    <ul class="mt-2 flex flex-col gap-2">
      <li v-for="book in credited" :key="book.key" class="leading-relaxed">
        <span class="font-semibold text-gray-800" dir="auto">{{ book.name }}</span>
        <span> — </span>
        <a
          v-if="BOOK_COVER_CREDITS[book.key].url"
          :href="BOOK_COVER_CREDITS[book.key].url"
          target="_blank"
          rel="noopener noreferrer"
          class="underline underline-offset-2 hover:text-brand"
        >{{ t(`hadith.coverCredits.${book.key}`) }}</a>
        <span v-else>{{ t(`hadith.coverCredits.${book.key}`) }}</span>
      </li>
    </ul>
  </details>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronDown } from '@lucide/vue'
import { BOOK_COVER_CREDITS } from './bookCovers.js'

const { t } = useI18n({ useScope: 'global' })

const props = defineProps({
  books: { type: Array, default: () => [] },
})

const credited = computed(() => props.books.filter(b => b.key in BOOK_COVER_CREDITS))
</script>
