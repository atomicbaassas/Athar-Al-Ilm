<!-- Search or filter field with a visible magnifier and an accessible name. -->
<template>
  <label class="relative block">
    <span class="sr-only">{{ label }}</span>
    <i class="pi pi-search pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-faint" aria-hidden="true" />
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
defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue'])
</script>
