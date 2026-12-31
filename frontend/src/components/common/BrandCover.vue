<!--
  Branded cover drawn in code: one colour per seed, the mihrab mark, no gradients.
  variant "thumb": small square for rows (shows `label` or the icon).
  variant "banner": fills its parent's width (icon and optional title).
-->
<template>
  <div
    class="relative isolate flex shrink-0 overflow-hidden text-white"
    :class="variant === 'thumb' ? 'h-11 w-11 items-center justify-center rounded-xl' : 'h-full w-full min-h-24 flex-col justify-end p-4'"
    :style="{ backgroundColor: coverColor(seed, step) }"
    aria-hidden="true"
  >
    <svg
      class="pointer-events-none absolute -z-10 opacity-15"
      :class="variant === 'thumb' ? 'inset-1' : '-bottom-6 end-3 h-32 w-24'"
      viewBox="0 0 48 64"
      fill="none"
      stroke="currentColor"
      :stroke-width="variant === 'thumb' ? 4 : 2"
    >
      <path d="M6 62V26C6 14 16 6 24 2c8 4 18 12 18 24v36" />
      <path v-if="variant !== 'thumb'" d="M14 62V30c0-8 5-13 10-16 5 3 10 8 10 16v32" />
    </svg>

    <template v-if="variant === 'thumb'">
      <span v-if="label" class="text-sm font-semibold tabular-nums">{{ label }}</span>
      <component :is="iconComponent" v-else class="w-4 h-4 shrink-0" aria-hidden="true" />
    </template>
    <template v-else>
      <component :is="iconComponent" class="absolute start-4 top-4 w-5 h-5" aria-hidden="true" />
      <span v-if="title" class="line-clamp-3 text-base font-semibold leading-snug" dir="auto">{{ title }}</span>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { coverColor } from '@/utils/coverColor'
import { resolveCurriculumIcon } from '@/views/curriculum/curriculumIcons'

const props = defineProps({
  seed: { type: String, required: true },
  step: { type: Number, default: 0 },
  variant: { type: String, default: 'banner' },
  icon: { type: [String, Object, Function], default: 'book' },
  label: { type: [String, Number], default: '' },
  title: { type: String, default: '' },
})

const iconComponent = computed(() => resolveCurriculumIcon(props.icon))
</script>
