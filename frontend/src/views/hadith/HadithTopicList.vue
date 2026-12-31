<!-- Topic rows: cover thumb, the title as the source gives it, and its narration count. -->
<template>
  <ul role="list" class="flex flex-col gap-2 lg:gap-1">
    <li v-for="(topic, idx) in topics" :key="topic.id">
      <button
        type="button"
        class="flex w-full min-h-16 items-center gap-3 rounded-xl border p-3 text-start text-sm touch-manipulation transition-colors"
        :class="String(activeId) === String(topic.id)
          ? 'border-heading bg-highlight text-on-highlight font-semibold'
          : 'border-divider bg-card text-heading hover:border-field lg:border-transparent'"
        :aria-current="String(activeId) === String(topic.id) ? 'true' : undefined"
        @click="emit('select', topic.id)"
      >
        <BrandCover variant="thumb" :seed="String(topic.id)" :step="idx" />
        <span class="min-w-0 flex-1">
          <span class="block leading-snug" dir="auto">{{ topic.title }}</span>
          <span class="block text-xs font-normal tabular-nums mt-0.5 text-body">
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
