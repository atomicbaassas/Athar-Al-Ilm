<!-- Previous / position / next, kept in reach at the bottom of the screen. Arrow keys work too. -->
<template>
  <nav
    class="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-2 shadow-sm"
    :aria-label="t('hadith.pages')"
  >
    <button type="button" class="athar-btn-secondary gap-2" :disabled="!hasPrev" @click="emit('prev')">
      <ChevronLeft class="w-4 h-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
      {{ t('hadith.prev') }}
    </button>
    <p class="text-xs tabular-nums text-gray-600" aria-live="polite">{{ position }}</p>
    <button type="button" class="athar-btn-secondary gap-2" :disabled="!hasNext" @click="emit('next')">
      {{ t('hadith.next') }}
      <ChevronRight class="w-4 h-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
    </button>
  </nav>
</template>

<script setup>
import { onBeforeUnmount, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { ChevronLeft, ChevronRight } from '@lucide/vue'

const props = defineProps({
  position: { type: String, default: '' },
  hasPrev: { type: Boolean, default: false },
  hasNext: { type: Boolean, default: false },
})

const emit = defineEmits(['prev', 'next'])

const { t } = useI18n({ useScope: 'global' })

function onKey(event) {
  if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return
  const forward = (event.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl')
  if (forward && props.hasNext) emit('next')
  else if (!forward && props.hasPrev) emit('prev')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
