<!--
  The one pop-up. Render it with v-if; Escape, the backdrop and the close button all emit `close`.
  Title and actions stay in view, only the middle scrolls. `lg` and `xl` fill the screen on phones.
  Forms pass their data as `guard`: closing or leaving with unsaved changes then asks first.
-->
<template>
  <div
    class="fixed inset-0 !m-0 z-[60] flex items-center justify-center bg-footer/60"
    :class="size === 'md' ? 'p-4' : 'sm:p-4'"
    @mousedown.self="pressed = true"
    @click.self="pressed && requestClose()"
  >
    <div
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      tabindex="-1"
      class="flex w-full flex-col border-divider bg-card text-body focus:outline-none"
      :class="SIZES[size]"
      @mousedown="pressed = false"
    >
      <div class="flex shrink-0 items-center justify-between gap-4 border-b border-divider px-5 py-3 sm:px-7">
        <div class="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h2 class="text-2xl font-medium leading-tight text-heading">{{ title }}</h2>
          <slot name="status" />
        </div>
        <button type="button" class="-me-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-panel" :aria-label="closeLabel" @click="requestClose">
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"><slot /></div>
      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-divider px-5 py-3 sm:px-7">
        <slot name="actions" :close="requestClose" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useModalA11y } from '@/composables/useModalA11y'
import { useUnsavedChanges } from '@/composables/useUnsavedChanges'

const SHEET = 'h-[100dvh] sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-[14px] sm:border'
const SIZES = {
  md: 'max-h-[calc(100dvh-2rem)] max-w-lg rounded-[14px] border',
  lg: `${SHEET} max-w-3xl`,
  xl: `${SHEET} max-w-6xl`,
}

const props = defineProps({
  title: { type: String, required: true },
  closeLabel: { type: String, required: true },
  size: { type: String, default: 'md' },
  guard: { type: Object, default: null },
})
const emit = defineEmits(['close'])
const { t } = useI18n({ useScope: 'global' })

// Dragging a text selection out of a box ends in a click on the backdrop. That is not a wish to close.
const pressed = ref(false)

const unsaved = props.guard && useUnsavedChanges(() => ({ guard: props.guard }))
unsaved?.markClean()

function requestClose() {
  if (unsaved?.dirty.value && !window.confirm(t('admin.common.unsavedChanges'))) return
  emit('close')
}

useModalA11y(ref(true), requestClose)
defineExpose({ markClean: () => unsaved?.markClean() })
</script>
