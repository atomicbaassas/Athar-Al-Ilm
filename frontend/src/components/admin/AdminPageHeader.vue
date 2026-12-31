<!-- The one admin page header: title, one line of description, one primary action. Stacks under 640px. -->
<template>
  <header class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
    <div class="min-w-0">
      <h1 class="text-2xl font-semibold leading-tight text-heading">{{ title }}</h1>
      <p v-if="description" class="mt-1 truncate text-sm text-body" :title="description">{{ description }}</p>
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
