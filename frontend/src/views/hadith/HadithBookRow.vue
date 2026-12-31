<!-- One book in the books list: its shelf colour, name and narration count. -->
<template>
  <button
    type="button"
    class="flex min-h-[60px] w-full items-center gap-4 pe-3.5 text-start touch-manipulation"
    :class="selected ? 'bg-panel' : ''"
    :aria-current="selected ? 'true' : undefined"
    @click="emit('select', book.key)"
  >
    <span class="dock-grow w-3.5 shrink-0 self-stretch" aria-hidden="true" :style="{ background: bar }" />
    <span class="dock-follow min-w-0 flex-1 font-medium text-heading" :lang="language === 'ar' ? 'ar' : undefined"><bdi>{{ bookName(book, language) }}</bdi></span>
    <span v-if="total != null" class="tabular-nums">
      {{ Number(total).toLocaleString('en-US') }} <span class="sr-only">{{ t('hadith.narrations', {}, { locale: language }) }}</span>
    </span>
  </button>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTheme } from '@/composables/useTheme'
import { BOOK_COLOURS } from './bookColours.js'
import { bookName } from './citations.js'

const { t } = useI18n({ useScope: 'global' })
const { theme } = useTheme()

const props = defineProps({
  book: { type: Object, required: true },
  // Set when a topic filter narrows the book.
  count: { type: Number, default: null },
  selected: { type: Boolean, default: false },
  language: { type: String, default: 'en' },
})

const emit = defineEmits(['select'])

const total = computed(() => props.count ?? props.book.total_hadiths)
const bar = computed(() => {
  const colour = BOOK_COLOURS[props.book.key]
  return (theme.value === 'dark' && colour?.darkBg) || colour?.bg
})
</script>
