<!-- Topic filter. On screens without the side panel it also switches between books and topics. -->
<template>
  <label class="min-w-0">
    <span class="sr-only">{{ t('hadith.categories') }}</span>
    <select
      class="athar-control truncate"
      data-testid="hadith-picker"
      :value="modelValue"
      @change="emit('pick', $event.target.value)"
    >
      <option value="">{{ t('hadith.allTopics') }}</option>
      <option v-for="topic in topics" :key="topic.id" :value="`cat:${topic.id}`">{{ topic.title }}</option>
      <optgroup v-if="otherView" :label="t('hadith.browseAs')">
        <option value="view">{{ otherView }}</option>
      </optgroup>
    </select>
  </label>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })

defineProps({
  modelValue: { type: String, required: true },
  topics: { type: Array, default: () => [] },
  otherView: { type: String, default: '' },
})

const emit = defineEmits(['pick'])
</script>
