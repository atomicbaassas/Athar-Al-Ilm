<!-- Search or filter field with a visible magnifier and an accessible name. -->
<template>
  <label class="relative block">
    <span class="sr-only">{{ label }}</span>
    <Search class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 shrink-0 text-gray-400" aria-hidden="true" />
    <input
      type="search"
      class="athar-control !ps-9 text-base sm:text-sm"
      :value="modelValue"
      :placeholder="label"
      autocomplete="off"
      enterkeyhint="search"
      @input="emit('update:modelValue', $event.target.value)"
    />
  </label>
</template>

<script setup>
import { Search } from '@lucide/vue'

defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])
</script>
