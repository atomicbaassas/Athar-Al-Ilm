<!--
  The slim bar above the reader on phones: the surah's name, which opens the surah list, then share
  and settings. Looks and measures as the Hadith reader's bar.
-->
<template>
  <div class="sticky top-0 z-30 flex h-[60px] items-center gap-0.5 border-b border-divider bg-card px-2">
    <button
      type="button"
      class="flex min-h-11 min-w-0 items-center gap-2 rounded-control px-2 font-semibold text-heading"
      :aria-label="t('quran.chooseSurah', { name })"
      @click="openList"
    >
      <span class="truncate">{{ selectedChapter }}. <bdi>{{ name }}</bdi></span>
      <i class="pi pi-chevron-down shrink-0 text-sm" aria-hidden="true" />
    </button>
    <span class="flex-1" />

    <template v-if="experience === 'read'">
      <button v-if="ayahs.length" type="button" :class="ICON" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
        <i class="pi pi-upload" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-settings
        :class="ICON"
        :aria-label="t('quran.player.settings')"
        :title="t('quran.player.settings')"
        aria-haspopup="dialog"
        :aria-expanded="optionsOpen ? 'true' : 'false'"
        @click="optionsOpen = true"
      >
        <i class="pi pi-sliders-h" aria-hidden="true" />
      </button>
    </template>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { surahTitle } from '@/api/quran'

const ICON = 'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading'

const {
  t, locale, route, router, experience, selectedChapter, activeSurah, ayahs, playingVerse,
  optionsOpen, copyShare, syncShareQuery,
} = inject('quranReader')

const name = computed(() => surahTitle(activeSurah.value, locale.value))

// Back to the list where the reader came from it; a link straight to the reader gets it as a new screen.
function openList() {
  const back = router.options.history.state?.back
  if (typeof back === 'string' && /^\/quran(\?|$)/.test(back) && !/[?&](surah|page)=/.test(back)) router.back()
  else router.push({ path: '/quran', query: { tab: experience.value } })
}

function share() {
  const verse = playingVerse.value || Number(route.query.ayah) || 1
  copyShare(verse)
  syncShareQuery(verse)
}
</script>
