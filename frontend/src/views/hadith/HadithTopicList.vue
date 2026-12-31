<!-- Topic rows: cover thumb, the title as the source gives it, and its narration count. -->
<template>
  <ul role="list" class="border-t border-heading">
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
})

const emit = defineEmits(['select'])
</script>
