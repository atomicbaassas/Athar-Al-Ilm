<template>
  <label class="flex min-h-[52px] min-w-0 flex-[1_1_320px] items-center gap-2.5 rounded-control border border-field bg-card px-4 focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-[3px] focus-within:outline-focus">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" class="shrink-0 text-body" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
    <input
      v-model="query"
      v-bind="$attrs"
      type="search"
      :aria-label="label"
      :placeholder="placeholder || label"
      class="min-w-0 flex-1 border-0 bg-transparent px-0.5 text-heading outline-none"
    >
    <slot />
  </label>
</template>

<script setup>
defineOptions({ inheritAttrs: false })
defineProps({
  label: { type: String, required: true },
  placeholder: { type: String, default: '' },
})
const query = defineModel({ type: String, default: '' })
</script>
