<template>
  <button
    :type="type"
    class="icon-btn inline-flex items-center justify-center min-h-11 min-w-11 w-11 h-11 rounded-lg transition-colors touch-manipulation"
    :class="toneClass"
    :aria-label="label"
    :disabled="disabled"
    v-tooltip.top="label"
    v-bind="$attrs"
  >
    <slot />
  </button>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  label: { type: String, required: true },
  type: { type: String, default: 'button' },
  tone: { type: String, default: 'neutral' }, // neutral | brand | danger
  disabled: { type: Boolean, default: false },
})

defineOptions({ inheritAttrs: false })

const toneClass = computed(() => {
  switch (props.tone) {
    case 'brand':
      return 'text-faint hover:text-heading hover:bg-panel'
    case 'danger':
      return 'text-faint hover:text-danger hover:bg-danger-bg'
    case 'neutral':
      return 'text-faint hover:text-body hover:bg-panel'
    default: {
      const _exhaustiveCheck = props.tone
      void _exhaustiveCheck
      return 'text-faint hover:text-body hover:bg-panel'
    }
  }
})
</script>
