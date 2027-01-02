<!--
  Save, share and settings for the narration on screen. Phones: a bar at the top that also names the
  book or topic and leads back to its list. Wide screens (`inline`): buttons under the narration.
-->
<template>
  <div :class="inline ? 'flex flex-wrap gap-2.5' : 'sticky top-0 z-30 flex h-[60px] items-center gap-0.5 border-b border-divider bg-card px-2'">
    <template v-if="!inline">
      <button
        type="button"
        class="flex min-h-11 min-w-0 items-center gap-2 rounded-control px-2 font-semibold text-heading"
        :aria-label="t('hadith.chooseFrom', { name })"
        @click="emit('choose')"
      >
        <span class="truncate" dir="auto">{{ name }}</span>
        <i class="pi pi-chevron-down shrink-0 text-sm" aria-hidden="true" />
      </button>
      <span class="flex-1" />
    </template>

    <button
      v-if="ready && bookmarkable"
      type="button"
      :class="[inline ? 'athar-btn-secondary !min-h-12 !px-5' : ICON, saved && inline ? '!border-heading !bg-panel' : '', saved && !inline ? 'bg-panel' : '']"
      :aria-pressed="saved ? 'true' : 'false'"
      :aria-label="inline ? undefined : t('hadith.save')"
      :title="t(saved ? 'hadith.unsave' : 'hadith.save')"
      @click="emit('save')"
    >
      <i class="pi" :class="saved ? 'pi-bookmark-fill' : 'pi-bookmark'" aria-hidden="true" />
      <template v-if="inline">{{ t('hadith.save') }}</template>
    </button>
    <button
      v-if="ready"
      type="button"
      :class="inline ? 'athar-btn-secondary !min-h-12 !px-5' : ICON"
      :aria-label="inline ? undefined : t('hadith.share')"
      @click="emit('share')"
    >
      <i class="pi pi-upload" aria-hidden="true" />
      <template v-if="inline">{{ t('hadith.share') }}</template>
    </button>
    <button
      type="button"
      :class="inline ? 'athar-btn-secondary !min-h-12 !min-w-12 !px-0' : ICON"
      :aria-label="t('hadith.settings')"
      :title="t('hadith.settings')"
      aria-haspopup="dialog"
      @click="emit('settings')"
    >
      <i class="pi pi-sliders-h" aria-hidden="true" />
    </button>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const ICON = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading'

defineProps({
  inline: { type: Boolean, default: false },
  name: { type: String, default: '' },
  // False while the narration is on its way: there is nothing to save or share yet.
  ready: { type: Boolean, default: false },
  bookmarkable: { type: Boolean, default: false },
  saved: { type: Boolean, default: false },
})

const emit = defineEmits(['choose', 'save', 'share', 'settings'])

const { t } = useI18n({ useScope: 'global' })
</script>
