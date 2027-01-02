<!-- Topic rows: cover thumb, the title as the source gives it, and its narration count.
     `plain` rows, for wide screens, drop the cover and put the count at the end. -->
<template>
  <ul v-if="plain" role="list">
    <li v-for="topic in topics" :key="topic.id" class="border-b border-divider">
      <button
        type="button"
        class="flex min-h-14 w-full items-center justify-between gap-4 px-3 py-1 text-start text-heading touch-manipulation"
        :class="String(activeId) === String(topic.id) ? 'bg-now font-semibold' : ''"
        :aria-current="String(activeId) === String(topic.id) ? 'true' : undefined"
        @click="emit('select', topic.id)"
      >
        <span class="min-w-0 leading-snug" dir="auto">{{ topic.title }}</span>
        <span class="text-sm font-normal tabular-nums text-body">
          {{ Number(topic.hadeeths_count).toLocaleString('en-US') }} <span class="sr-only">{{ t('hadith.narrations') }}</span>
        </span>
      </button>
    </li>
  </ul>
  <ul v-else role="list" class="border-t border-heading">
    <li v-for="(topic, idx) in topics" :key="topic.id" class="border-b border-divider">
      <button
        type="button"
        class="flex min-h-[60px] w-full items-center gap-4 py-2 pe-3.5 text-start touch-manipulation"
        :class="String(activeId) === String(topic.id) ? 'bg-panel' : ''"
        :aria-current="String(activeId) === String(topic.id) ? 'true' : undefined"
        @click="emit('select', topic.id)"
      >
        <BrandCover variant="thumb" :seed="String(topic.id)" :step="idx" />
        <span class="min-w-0 flex-1">
          <span class="block font-medium leading-snug text-heading" dir="auto">{{ topic.title }}</span>
          <span class="mt-0.5 block text-sm tabular-nums">
            {{ topic.hadeeths_count }} {{ t('hadith.narrations') }}
          </span>
        </span>
      </button>
    </li>
  </ul>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import BrandCover from '@/components/common/BrandCover.vue'

const { t } = useI18n({ useScope: 'global' })

defineProps({
  topics: { type: Array, default: () => [] },
  activeId: { type: [String, Number], default: null },
  plain: { type: Boolean, default: false },
})

const emit = defineEmits(['select'])
</script>
