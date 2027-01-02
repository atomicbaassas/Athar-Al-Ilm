<template>
  <label class="flex min-h-[52px] min-w-0 flex-[1_1_320px] items-center gap-2.5 rounded-control border border-field bg-card px-4 focus-within:outline-solid focus-within:outline-[3px] focus-within:outline-offset-[3px] focus-within:outline-focus">
    <i class="pi pi-search shrink-0 text-lg text-body" aria-hidden="true" />
    <input
      v-model="query"
      v-bind="$attrs"
      type="search"
      :aria-label="label"
      :placeholder="placeholder || label"
      class="min-w-0 flex-1 border-0 bg-transparent px-0.5 text-heading outline-hidden"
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
