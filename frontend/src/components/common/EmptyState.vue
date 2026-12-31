<template>
  <section
    class="empty-state rounded-[14px] border border-divider bg-card px-5 py-16 text-center"
    :aria-labelledby="titleId"
  >
    <h2 :id="titleId" class="mb-1.5 text-[22px] font-medium leading-snug text-heading">
      {{ title }}
    </h2>
    <p class="mx-auto mb-6 max-w-md">
      {{ description }}
    </p>
    <div class="flex flex-wrap items-center justify-center gap-3">
      <slot name="action" />
      <button
        v-if="clearLabel"
        type="button"
        class="athar-btn-secondary"
        @click="$emit('clear')"
      >
        {{ clearLabel }}
      </button>
    </div>
  </section>
</template>

<script setup>
let emptySeq = 0
const titleId = `empty-title-${++emptySeq}`

defineProps({
  title: { type: String, required: true },
  description: { type: String, required: true },
  clearLabel: { type: String, default: '' },
})

defineEmits(['clear'])
</script>
