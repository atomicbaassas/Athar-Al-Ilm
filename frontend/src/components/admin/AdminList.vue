<!-- The one admin list: loading, error, empty and "nothing matches" states, then rows (AdminRow) in one frame. -->
<template>
  <div>
    <p v-if="error" role="alert" class="mb-4 rounded-card border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{{ error }}</p>
    <div v-if="loading && !count" class="divide-y divide-divider rounded-card border border-divider bg-card" aria-hidden="true">
      <div v-for="n in 5" :key="n" class="flex h-[72px] animate-pulse items-center gap-4 px-4 sm:px-5">
        <div class="h-10 w-10 rounded-control bg-panel" />
        <div class="h-4 w-1/3 rounded-control bg-panel" />
      </div>
    </div>
    <EmptyState v-else-if="!count && filtered" :title="noMatchTitle" :description="noMatchText" :clear-label="clearLabel" @clear="$emit('clear')" />
    <EmptyState v-else-if="!count && !error" :title="emptyTitle" :description="emptyText">
      <template v-if="$slots.empty" #action><slot name="empty" /></template>
    </EmptyState>
    <ul v-else-if="count" class="divide-y divide-divider rounded-card border border-divider bg-card">
      <slot />
    </ul>
  </div>
</template>

<script setup>
import EmptyState from '@/components/common/EmptyState.vue'

defineProps({
  /** Rows on screen after search and filters. */
  count: { type: Number, required: true },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  emptyTitle: { type: String, default: '' },
  emptyText: { type: String, default: '' },
  /** A search or filter is on, so zero rows means "nothing matches". */
  filtered: { type: Boolean, default: false },
  noMatchTitle: { type: String, default: '' },
  noMatchText: { type: String, default: '' },
  clearLabel: { type: String, default: '' },
})
defineEmits(['clear'])
</script>
