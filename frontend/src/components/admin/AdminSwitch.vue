<template>
  <button type="button" role="switch" :aria-checked="modelValue" :aria-label="label"
    class="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center"
    @click="emit('update:modelValue', !modelValue)">
    <span class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors" :class="modelValue ? 'bg-navy' : 'bg-field'">
      <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform"
        :class="modelValue ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
    </span>
  </button>
</template>

<script setup>
defineProps({
  modelValue: { type: Boolean, required: true },
  label: { type: String, required: true },
})
const emit = defineEmits(['update:modelValue'])
</script>
