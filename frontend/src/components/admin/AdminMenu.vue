<!-- A button that opens a short list of actions. Used for the "more" button of a list row and for the account button. -->
<template>
  <div ref="root" class="relative" @keydown.esc.stop="shut(true)">
    <button
      ref="trigger"
      type="button"
      :aria-label="label"
      :aria-expanded="open"
      :class="triggerClass"
      @click="toggle"
    >
      <slot name="trigger"><i class="pi pi-ellipsis-v" aria-hidden="true" /></slot>
    </button>
    <div
      v-if="open"
      class="absolute end-0 z-30 w-max min-w-52 max-w-[80vw] rounded-[14px] border border-divider bg-card p-1.5 text-body shadow-lg"
      :class="up ? 'bottom-full mb-1' : 'top-full mt-1'"
      @click="shut()"
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue'

defineProps({
  /** Leave out when the button shows its own text. */
  label: { type: String, default: undefined },
  triggerClass: { type: String, default: 'inline-flex h-11 w-11 items-center justify-center rounded-full text-body hover:bg-panel hover:text-heading' },
})

const root = ref(null)
const trigger = ref(null)
const open = ref(false)
const up = ref(false)

const outside = (e) => { if (!root.value?.contains(e.target)) shut() }

function toggle() {
  if (open.value) return shut()
  // Near the bottom of the screen the list opens upwards.
  up.value = window.innerHeight - trigger.value.getBoundingClientRect().bottom < 240
  open.value = true
  document.addEventListener('pointerdown', outside)
}
function shut(refocus = false) {
  open.value = false
  document.removeEventListener('pointerdown', outside)
  if (refocus) trigger.value?.focus()
}
onBeforeUnmount(() => document.removeEventListener('pointerdown', outside))
</script>
