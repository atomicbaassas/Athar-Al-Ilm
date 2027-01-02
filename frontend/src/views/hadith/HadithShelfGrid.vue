<!-- The nine books as covers, in shelf order. The cover is decoration; the name and count are text under it. -->
<template>
  <ul v-dock="'libraryCovers'" class="grid grid-cols-3 gap-x-3.5 gap-y-4 lg:grid-cols-9 lg:gap-x-3 xl:gap-x-5">
    <li v-for="{ shelf, book } in shown" :key="book.key" class="dock-item min-w-0">
      <button type="button" class="dock-grow block w-full text-start touch-manipulation" @click="emit('select', book.key)">
        <span class="cover" aria-hidden="true" :style="colours(shelf)">
          <span class="spine" />
          <span class="arch"><span class="cal" :style="{ maskImage: `url(&quot;${shelf.art}&quot;)`, WebkitMaskImage: `url(&quot;${shelf.art}&quot;)` }" /></span>
        </span>
        <span class="mt-2 block text-sm font-medium leading-tight text-heading lg:mt-3.5" :lang="language === 'ar' ? 'ar' : undefined"><bdi>{{ bookName(book, language) }}</bdi></span>
        <span v-if="counts[book.key] > 0" class="block text-xs tabular-nums">
          {{ counts[book.key].toLocaleString('en-US') }} <span class="sr-only">{{ t('hadith.narrations') }}</span>
        </span>
      </button>
    </li>
  </ul>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SHELF } from '@/components/home/shelf.js'
import { useTheme } from '@/composables/useTheme'
import { bookName } from './citations.js'

const props = defineProps({
  books: { type: Array, required: true },
  // Narrations per book key. A book with no number here shows none: unknown is not zero.
  counts: { type: Object, required: true },
  language: { type: String, default: 'en' },
})

const emit = defineEmits(['select'])

const { t } = useI18n({ useScope: 'global' })
const { theme } = useTheme()

const shown = computed(() => SHELF
  .map(shelf => ({ shelf, book: props.books.find(b => b.key === shelf.key) }))
  .filter(row => row.book))

const colours = shelf => ({
  '--cover': (theme.value === 'dark' && shelf.darkBg) || shelf.bg,
  '--cal': shelf.cal,
})
</script>

<style scoped>
.cover {
  position: relative;
  display: flex;
  box-sizing: border-box;
  height: 124px;
  padding-block: 14px 10px;
  padding-inline: 18px 10px;
  border-start-start-radius: 3px;
  border-end-start-radius: 3px;
  border-start-end-radius: 9px;
  border-end-end-radius: 9px;
  background: var(--cover);
  box-shadow: inset 0 0 0 1px rgb(var(--field) / 0.45);
}
.spine {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 8px;
  width: 1.5px;
  background: var(--cal);
  opacity: 0.55;
}
.arch {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  padding: 16px 9px 9px;
  border: 1.5px solid var(--cal);
  border-radius: 70px 70px 4px 4px;
}
/* The calligraphy takes the book's own colour, as on the home shelf. */
.cal {
  width: 100%;
  background: var(--cal);
  -webkit-mask: center / contain no-repeat;
  mask: center / contain no-repeat;
}
@media (min-width: 1024px) {
  .cover { height: 192px; }
}
</style>
