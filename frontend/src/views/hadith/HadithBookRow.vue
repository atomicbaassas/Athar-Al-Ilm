<!-- One book in the books list: cover, name, Arabic name and narration count. -->
<template>
  <button
    type="button"
    class="flex w-full items-center gap-3 rounded-xl border p-3 text-start text-sm touch-manipulation transition-colors"
    :class="selected
      ? 'border-brand bg-brand-muted text-brand font-semibold'
      : 'border-gray-200 bg-white text-gray-800 hover:border-brand/40 lg:border-transparent'"
    :aria-current="selected ? 'true' : undefined"
    @click="emit('select', book.key)"
  >
    <img
      v-if="!failed"
      :src="bookCoverSrc(book.key)"
      alt=""
      width="44"
      height="66"
      loading="lazy"
      decoding="async"
      class="h-[66px] w-11 shrink-0 rounded-md border border-gray-200 object-cover"
      @error="failed = true"
    />
    <BrandCover v-else variant="thumb" icon="book" :seed="book.key" :step="step" />
    <span class="flex min-w-0 flex-1 flex-col gap-1">
      <span class="block truncate leading-6" :lang="language === 'ar' ? 'ar' : undefined"><bdi>{{ bookName(book, language) }}</bdi></span>
      <span v-if="count ?? book.total_hadiths" class="block text-xs font-normal leading-5 tabular-nums text-gray-500">
        {{ count ?? book.total_hadiths }} {{ t('hadith.narrations', {}, { locale: language }) }}
      </span>
    </span>
  </button>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import BrandCover from '@/components/common/BrandCover.vue'
import { bookCoverSrc } from './bookCovers.js'
import { bookName } from './citations.js'

const { t } = useI18n({ useScope: 'global' })

defineProps({
  book: { type: Object, required: true },
  step: { type: Number, default: 0 },
  // Set when a topic filter narrows the book.
  count: { type: Number, default: null },
  selected: { type: Boolean, default: false },
  language: { type: String, default: 'en' },
})

const emit = defineEmits(['select'])

const failed = ref(false)
</script>
