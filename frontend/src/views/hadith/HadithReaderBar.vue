<!--
  Save, share and settings for the narration on screen. Phones: a bar at the top with the way back
  to the list, and the book's or topic's name, which opens the same list in a sheet. Wide screens (`inline`): buttons under the narration.
-->
<template>
  <div :class="inline ? 'flex flex-wrap gap-2.5' : 'sticky top-0 z-30 flex h-[60px] items-center gap-1 border-b border-divider bg-card px-2'">
    <template v-if="!inline">
      <button type="button" class="athar-icon-btn" :aria-label="t('hadith.backToList')" :title="t('hadith.backToList')" @click="emit('back')">
        <i class="pi pi-arrow-left rtl:rotate-180" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="flex min-h-11 me-auto min-w-0 items-center gap-1 rounded-control px-1 font-semibold text-heading max-[389px]:text-sm"
        :aria-label="t('hadith.chooseFrom', { name })"
        aria-haspopup="dialog"
        @click="emit('choose')"
      >
        <span class="truncate" dir="auto">{{ name }}</span>
        <i class="pi pi-chevron-down shrink-0 text-xs" aria-hidden="true" />
      </button>
    </template>

    <button
      v-if="ready && bookmarkable"
      type="button"
      :class="[inline ? 'athar-btn-secondary !min-h-12 !px-5' : ICON, saved && inline ? '!border-heading !bg-panel' : '', saved && !inline ? 'athar-icon-btn--on' : '']"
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
      <i class="pi pi-share-alt" aria-hidden="true" />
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

const ICON = 'athar-icon-btn'

defineProps({
  inline: { type: Boolean, default: false },
  name: { type: String, default: '' },
  // False while the narration is on its way: there is nothing to save or share yet.
  ready: { type: Boolean, default: false },
  bookmarkable: { type: Boolean, default: false },
  saved: { type: Boolean, default: false },
})

const emit = defineEmits(['back', 'choose', 'save', 'share', 'settings'])

const { t } = useI18n({ useScope: 'global' })
</script>
