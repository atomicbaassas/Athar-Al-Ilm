<!--
  The slim bar above the reader on phones: back to the surah list, the surah's name, which opens the
  same list in a sheet to change surah without leaving, then share and settings.
-->
<template>
  <div class="sticky top-0 z-30 flex h-[60px] items-center gap-1.5 border-b border-divider bg-card px-2">
    <button type="button" class="athar-icon-btn" :aria-label="t('quran.backToSurahs')" :title="t('quran.backToSurahs')" @click="toList">
      <i class="pi pi-arrow-left rtl:rotate-180" aria-hidden="true" />
    </button>
    <button
      type="button"
      class="flex min-h-11 min-w-0 items-center gap-2 rounded-control px-2 font-semibold text-heading"
      :aria-label="t('quran.chooseSurah', { name })"
      aria-haspopup="dialog"
      :aria-expanded="choosing ? 'true' : 'false'"
      @click="choosing = true"
    >
      <span class="truncate">{{ selectedChapter }}. <bdi>{{ name }}</bdi></span>
      <i class="pi pi-chevron-down shrink-0 text-sm" aria-hidden="true" />
    </button>
    <span class="flex-1" />

    <template v-if="experience === 'read'">
      <button v-if="ayahs.length" type="button" class="athar-icon-btn" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
        <i class="pi pi-share-alt" aria-hidden="true" />
      </button>
      <button
        type="button"
        data-settings
        class="athar-icon-btn"
        :aria-label="t('quran.player.settings')"
        :title="t('quran.player.settings')"
        aria-haspopup="dialog"
        :aria-expanded="optionsOpen ? 'true' : 'false'"
        @click="optionsOpen = true"
      >
        <i class="pi pi-sliders-h" aria-hidden="true" />
      </button>
    </template>

    <SheetPanel v-if="choosing" modal :title="t('quran.surahs')" @close="choosing = false">
      <SurahList in-sheet class="min-h-[70dvh]" @chosen="choosing = false" />
    </SheetPanel>
  </div>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
import SurahList from './SurahList.vue'
import { surahTitle } from '@/api/quran'

const {
  t, locale, route, router, experience, selectedChapter, activeSurah, ayahs, playingVerse,
  optionsOpen, copyShare, syncShareQuery,
} = inject('quranReader')

const name = computed(() => surahTitle(activeSurah.value, locale.value))

const choosing = ref(false)

// Back to the list where the reader came from it; a link straight to the reader gets it as a new screen.
function toList() {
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
