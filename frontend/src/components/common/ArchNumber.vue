<!-- A number inside a small arch, such as an ayah's. The current one is marigold. -->
<template>
  <span
    class="inline-flex h-[38px] w-8 shrink-0 items-center justify-center rounded-[32px_32px_5px_5px] border-[1.5px] pt-1 text-xs font-medium"
    :class="current ? 'border-highlight bg-highlight text-on-highlight' : 'border-field text-quiet'"
  >{{ n }}</span>
</template>

<script setup>
defineProps({
  n: { type: Number, required: true },
  current: { type: Boolean, default: false },
})
</script>
