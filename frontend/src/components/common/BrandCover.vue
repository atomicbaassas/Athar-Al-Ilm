<!--
  Branded cover drawn in code: navy, marigold or coral with the matching pattern.
  Siblings pass `step` (their position) so neighbours differ; otherwise the seed decides.
  variant "thumb": small square for rows (shows `label` or the icon).
  variant "banner": fills its parent; a book cover with its title when `title` is set.
-->
<template>
  <div
    class="relative isolate flex shrink-0 overflow-hidden"
    :class="[
      `cover-${coverIndex(seed, step)}`,
      variant === 'thumb' ? 'h-11 w-11 items-center justify-center rounded-control' : 'h-full w-full min-h-24 flex-col justify-end p-6',
    ]"
    aria-hidden="true"
  >
    <template v-if="variant === 'thumb'">
      <span v-if="label" class="font-medium tabular-nums">{{ label }}</span>
      <i v-else :class="['pi', icon]" />
    </template>
    <template v-else>
      <span class="cover-pattern" />
      <span v-if="title" class="line-clamp-5 text-2xl font-medium leading-tight" dir="auto">{{ title }}</span>
      <i v-else :class="['pi', icon, 'text-3xl']" />
    </template>
  </div>
</template>

<script setup>
import { coverIndex } from '@/utils/coverColor'

defineProps({
  seed: { type: String, required: true },
  step: { type: Number, default: undefined },
  variant: { type: String, default: 'banner' },
  icon: { type: String, default: 'pi-book' },
  label: { type: [String, Number], default: '' },
  title: { type: String, default: '' },
})
</script>
