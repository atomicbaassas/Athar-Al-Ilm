<!-- What is known about a narration: narrator, books, encyclopedia number and link. -->
<template>
  <div class="text-sm">
    <dl v-if="facts.length || alsoBooks.length" class="grid grid-cols-[minmax(4.5rem,auto)_1fr] gap-x-4 gap-y-2">
      <template v-for="fact in facts" :key="fact.label">
        <dt>{{ fact.label }}</dt>
        <dd class="min-w-0 text-heading"><bdi>{{ fact.value }}</bdi></dd>
      </template>
      <template v-if="alsoBooks.length">
        <dt>{{ t('hadith.alsoIn') }}</dt>
        <dd class="min-w-0 space-y-1 text-heading">
          <div v-for="(entry, i) in alsoBooks" :key="i"><bdi>{{ entry }}</bdi></div>
        </dd>
      </template>
    </dl>
    <p v-if="source" class="mt-2">{{ t('hadith.sourceLabel') }}: <bdi>{{ source }}</bdi></p>
    <a v-if="creditUrl" :href="creditUrl" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center gap-1 font-medium text-heading underline underline-offset-4">
      HadeethEnc.com
      <i class="pi pi-external-link" aria-hidden="true" />
    </a>
    <p v-if="note" class="mt-2">{{ note }}</p>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

defineProps({
  facts: { type: Array, default: () => [] },
  alsoBooks: { type: Array, default: () => [] },
  source: { type: String, default: '' },
  creditUrl: { type: String, default: '' },
  note: { type: String, default: '' },
})

const { t } = useI18n({ useScope: 'global' })
</script>
