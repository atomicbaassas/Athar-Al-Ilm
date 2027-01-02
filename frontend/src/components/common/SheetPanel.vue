<!--
  Settings and the like, beside what they change. Below `lg` a sheet from the bottom, always modal.
  From `lg` a panel at the reading end of the screen that leaves the page usable, unless `modal`.
  Render it with v-if; Escape, the close button and the backdrop emit `close`.
  A page with bars that must stay in view sets `--sheet-top` and `--sheet-bottom` on :root.
-->
<template>
  <Teleport to="body">
    <div v-if="isModal" data-backdrop aria-hidden="true" class="fixed inset-0 z-[60] bg-footer/55" @click="emit('close')" />
    <section
      ref="panel"
      role="dialog"
      :aria-modal="isModal ? 'true' : undefined"
      :aria-labelledby="titleId"
      tabindex="-1"
      class="fixed inset-x-0 bottom-0 z-[60] flex max-h-[85dvh] flex-col rounded-t-card bg-page text-body focus:outline-hidden lg:inset-x-auto lg:bottom-[var(--sheet-bottom,0px)] lg:end-0 lg:top-[var(--sheet-top,0px)] lg:max-h-none lg:w-[340px] lg:rounded-none lg:border-s lg:border-divider lg:bg-panel"
    >
      <span class="mx-auto mt-2.5 h-[5px] w-10 shrink-0 rounded-full bg-field lg:hidden" aria-hidden="true" />
      <div class="flex shrink-0 items-center justify-between gap-4 px-5 lg:px-6 lg:pt-4">
        <h2 :id="titleId" class="min-w-0 text-2xl font-semibold text-heading">{{ title }}</h2>
        <button type="button" class="-me-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading hover:bg-card" :aria-label="t('announce.close')" @click="emit('close')">
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>
      <div class="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-2 lg:space-y-5 lg:px-6 lg:pt-3">
        <slot />
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, onUnmounted, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useModalA11y } from '@/composables/useModalA11y'

const props = defineProps({
  title: { type: String, required: true },
  modal: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])
const { t } = useI18n({ useScope: 'global' })
const titleId = useId()
const panel = ref(null)

// The button that opened the panel, read before anything moves the focus.
const opener = globalThis.document?.activeElement

const wide = globalThis.matchMedia?.('(min-width: 1024px)')
const isWide = ref(!!wide?.matches)
const onWidth = (event) => { isWide.value = event.matches }
wide?.addEventListener('change', onWidth)
const isModal = computed(() => props.modal || !isWide.value)

useModalA11y(isModal, () => emit('close'))

// On the panel itself: beside a usable page, Escape closes it only while the focus is in it.
onMounted(() => {
  panel.value.addEventListener('keydown', onKeydown)
  panel.value.focus()
})
// Turning a tablet changes the kind of panel: the focus stays in it.
watch(isModal, () => panel.value.focus(), { flush: 'post' })

// The modal kind hears Escape through useModalA11y.
function onKeydown(event) {
  if (event.key !== 'Escape' || isModal.value) return
  event.stopPropagation()
  emit('close')
}

// Give the focus back, unless the person has already moved on to the page beside the panel.
let heldFocus = false
onBeforeUnmount(() => { heldFocus = panel.value.contains(document.activeElement) || document.activeElement === document.body })
onUnmounted(() => {
  wide?.removeEventListener('change', onWidth)
  if (heldFocus) opener?.focus?.()
})
</script>
