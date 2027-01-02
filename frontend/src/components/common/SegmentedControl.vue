<!--
  One choice out of a few, as radio buttons in a row. `label` names the group; `hideLabel` keeps
  that name for screen readers only. An option's `lang` marks a label written in another language.
-->
<template>
  <fieldset class="min-w-0">
    <legend :class="hideLabel ? 'sr-only' : 'mb-2 text-sm font-medium text-heading'">{{ label }}</legend>
    <div class="flex flex-wrap gap-0.5 rounded-card border border-field bg-card p-[3px]">
      <label v-for="(option, index) in options" :key="option.value" class="relative flex min-h-11 flex-1">
        <input
          type="radio"
          class="peer absolute inset-0 m-0 h-full w-full cursor-pointer opacity-0"
          :name="name"
          :value="option.value"
          :checked="option.value === modelValue"
          @change="emit('update:modelValue', option.value)"
          @keydown="onKey($event, index)"
        />
        <span
          :lang="option.lang"
          dir="auto"
          class="flex w-full items-center justify-center rounded-control px-1 text-center text-sm font-medium leading-tight text-body peer-checked:bg-navy peer-checked:text-on-navy peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-1 peer-focus-visible:outline-focus"
        >{{ option.label }}</span>
      </label>
    </div>
  </fieldset>
</template>

<script setup>
import { useId } from 'vue'

const props = defineProps({
  modelValue: { type: [String, Number], required: true },
  options: { type: Array, required: true },
  label: { type: String, required: true },
  hideLabel: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])
const name = useId()

const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

// Done here and not left to the browser, so that left and right follow the reading direction everywhere.
function onKey(event, index) {
  let step = STEPS[event.key]
  if (!step || event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  const sideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
  if (sideways && event.target.closest('[dir]')?.dir === 'rtl') step = -step
  const next = (index + step + props.options.length) % props.options.length
  const radio = event.target.closest('fieldset').querySelectorAll('input')[next]
  radio.focus()
  radio.click() // chooses it, and reports it through `change` like a tap
}
</script>
