<template>
  <component
    :is="to ? RouterLink : 'button'"
    v-bind="to ? { to } : { type: 'button' }"
    class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm hover:bg-panel disabled:opacity-60"
    :class="danger ? 'text-danger' : 'text-heading'"
  >
    <i v-if="icon" class="pi text-base" :class="icon" aria-hidden="true" />
    <slot />
  </component>
</template>

<script setup>
import { RouterLink } from 'vue-router'

defineProps({
  icon: { type: String, default: '' },
  to: { type: [String, Object], default: null },
  danger: { type: Boolean, default: false },
})
</script>
