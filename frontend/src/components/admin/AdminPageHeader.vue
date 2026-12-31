<!--
  The one admin page header. The title sits in the bar at the top of the admin area (AdminLayout);
  one line of description and the page's one main action open the page itself.
-->
<template>
  <Teleport to="#admin-title" defer :disabled="!inBar">
    <h1 class="truncate text-xl font-medium" :class="inBar ? 'text-white' : 'text-heading'">{{ title }}</h1>
  </Teleport>
  <header v-if="description || $slots.meta || $slots.actions" class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div class="min-w-0">
      <p v-if="description" class="text-sm text-body">{{ description }}</p>
      <slot name="meta" />
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-3">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
import { inject } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
const inBar = inject('adminTitleBar', false)
</script>
