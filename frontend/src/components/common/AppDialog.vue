<!-- The one pop-up. Render it with v-if; Escape, the backdrop and the close button all emit `close`. -->
<template>
  <div class="fixed inset-0 z-[60] flex items-center justify-center bg-footer/60 p-4" @click.self="$emit('close')">
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      tabindex="-1"
      class="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-[14px] border border-divider bg-card p-6 text-body focus:outline-none sm:p-7"
    >
      <div class="mb-4 flex items-start justify-between gap-4">
        <h2 class="text-[24px] font-medium leading-tight text-heading">{{ title }}</h2>
        <button type="button" class="-me-2 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading" :aria-label="closeLabel" @click="$emit('close')">
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>
      <slot />
      <div v-if="$slots.actions" class="mt-6 flex flex-wrap justify-end gap-3"><slot name="actions" /></div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useModalA11y } from '@/composables/useModalA11y'

defineProps({
  title: { type: String, required: true },
  closeLabel: { type: String, required: true },
})
const emit = defineEmits(['close'])
useModalA11y(ref(true), () => emit('close'))
</script>
