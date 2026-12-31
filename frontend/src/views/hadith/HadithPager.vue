<!-- Previous / next, at the end of the narration's action row. Arrow keys work too. -->
<template>
  <nav class="flex flex-wrap gap-2.5" :aria-label="t('hadith.pages')">
    <button v-if="hasPrev" type="button" class="athar-btn-secondary" @click="emit('prev')">{{ t('hadith.prev') }}</button>
    <button type="button" class="athar-btn-primary" :disabled="!hasNext" @click="emit('next')">{{ t('hadith.next') }}</button>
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
  if (event.target?.closest?.('input, textarea, select, [contenteditable]')) return
  const forward = (event.key === 'ArrowRight') !== (document.documentElement.dir === 'rtl')
  if (forward && props.hasNext) emit('next')
  else if (!forward && props.hasPrev) emit('prev')
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>
