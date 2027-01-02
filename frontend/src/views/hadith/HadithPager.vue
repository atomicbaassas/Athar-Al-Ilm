<!--
  Previous and next around where you are (the slot). Below 1024px a bar above the phone bar;
  from there, buttons at the end of the action row. Arrow keys work too.
-->
<template>
  <nav
    class="fixed inset-x-0 bottom-[calc(var(--phone-bar,0px)_+_var(--hadith-lift,0px))] z-30 flex items-center justify-between gap-2.5 border-t border-divider bg-card px-5 py-2 lg:static lg:ms-auto lg:border-0 lg:bg-transparent lg:p-0"
    :aria-label="t('hadith.pages')"
  >
    <button type="button" class="athar-btn-secondary !min-h-[50px] !min-w-[50px] !px-0 lg:!min-h-12 lg:!px-5" :disabled="!hasPrev" @click="emit('prev')">
      <i class="pi pi-chevron-left rtl:rotate-180" aria-hidden="true" />
      <span class="sr-only lg:not-sr-only">{{ t('hadith.prev') }}</span>
    </button>
    <slot />
    <button type="button" class="athar-btn-secondary !min-h-[50px] !min-w-[50px] !px-0 lg:!min-h-12 lg:!px-5" :disabled="!hasNext" :aria-label="t('hadith.next')" @click="emit('next')">
      <span class="hidden lg:inline">{{ t('hadith.nextShort') }}</span>
      <i class="pi pi-chevron-right rtl:rotate-180" aria-hidden="true" />
    </button>
  </nav>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  hasPrev: { type: Boolean, default: false },
  hasNext: { type: Boolean, default: false },
})

const emit = defineEmits(['prev', 'next'])

const { t } = useI18n({ useScope: 'global' })

function onKey(event) {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  // Not while typing, nor inside a pop-up or the settings.
  if (event.target?.closest?.('input, textarea, select, [contenteditable], [role="dialog"]')) return
  const forward = (event.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl')
  if (forward && props.hasNext) emit('next')
  else if (!forward && props.hasPrev) emit('prev')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
