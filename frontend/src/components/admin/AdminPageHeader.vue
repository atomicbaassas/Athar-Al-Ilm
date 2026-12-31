<!-- The one admin page header: title, one line of description under it, and the page's one main action. -->
<template>
  <header class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div class="min-w-0">
      <h1 class="text-3xl font-medium text-heading"><bdi>{{ title }}</bdi></h1>
      <p v-if="description" class="mt-1.5 text-sm text-body">{{ description }}</p>
      <slot name="meta" />
    </div>
    <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-3">
      <slot name="actions" />
    </div>
  </header>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  description: { type: String, default: '' },
})
</script>
