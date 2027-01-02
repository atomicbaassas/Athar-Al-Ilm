<!--
  The Quran's home. Below 1024px it is the screen at /quran: the title band with the tabs, Continue,
  and the surah list. From 1024px only the list stays, as the column beside the reader.
-->
<template>
  <div class="quran-home" :data-quran-home="atHome ? '' : undefined">
    <!-- Left out once the reader is what shows, so the page has one heading. -->
    <PageHeader v-if="!mounted || onList" class="quran-band lg:hidden" :title="t('quran.title')">
      <template #tabs>
        <QuranTabs :active="experience" @select="setExperience" />
      </template>
    </PageHeader>

    <div class="home-body flex flex-col gap-3.5 px-gutter pt-4 lg:sticky lg:gap-3 lg:pe-4 lg:ps-6 lg:pt-5">
      <section
        v-if="place && surah"
        data-continue
        class="flex items-center gap-3.5 rounded-card border border-divider bg-card p-3.5 lg:hidden"
        :aria-label="t('quran.continue')"
      >
        <button
          type="button"
          class="inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight disabled:opacity-40"
          :aria-label="isPlaying ? t('quran.pause') : t('quran.playFromAyah', { n: place.verse })"
          :disabled="!live && !ayahs.length"
          @click="onPlay"
        >
          <svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
        </button>
        <button type="button" class="min-w-0 flex-1 rounded-control text-start" @click="open">
          <span class="block text-xs text-body">{{ t('quran.continue') }}</span>
          <span class="mb-2 mt-px block font-semibold text-heading">
            {{ t('quran.surahVerse', { surah: surahTitle(surah, locale), n: place.verse }) }}
          </span>
          <span class="flex h-1 gap-1" aria-hidden="true">
            <span v-for="(fill, i) in fills" :key="i" class="flex-1 overflow-hidden rounded-full bg-track">
              <span class="block h-full bg-highlight" :style="{ width: `${fill}%` }" />
            </span>
          </span>
        </button>
      </section>

      <SurahList />
    </div>
  </div>
</template>

<script setup>
import { computed, inject, ref, watch } from 'vue'
import PageHeader from '@/components/common/PageHeader.vue'
import QuranTabs from './QuranTabs.vue'
import SurahList from './SurahList.vue'
import { surahTitle } from '@/api/quran'
import { ICONS } from './playerState'

const bag = inject('quranReader')
const {
  t, locale, route, experience, setExperience, surahs, selectedChapter, ayahs, playingVerse, isPlaying,
  resumed, verseCount, selectChapter, playVerse, toggleStickyPlay,
} = bag

const atHome = computed(() => bag.atHome.value)
const mounted = computed(() => bag.mounted.value)
const onList = computed(() => Boolean(bag.onList()))

// Where the address has last been, which stays after going back to the list.
const visited = ref(null)
watch(() => [route.path, route.query.surah, route.query.ayah], ([path, chapter, verse]) => {
  if (path === '/quran' && chapter) visited.value = { chapter: Number(chapter), verse: Number(verse) || 1 }
}, { immediate: true })

const live = computed(() => playingVerse.value != null)
// What is being recited, then what was last opened, then the saved place. Nothing on a first visit.
const place = computed(() => (
  live.value ? { chapter: selectedChapter.value, verse: playingVerse.value } : visited.value || resumed.value
))
const surah = computed(() => surahs.value.find((s) => s.chapter === place.value?.chapter))
// A segment for each ayah up to 20, one line above that, as on the player.
const fills = computed(() => {
  const total = Number(verseCount(surah.value)) || 1
  const verse = place.value.verse
  if (total > 20) return [(verse / total) * 100]
  return Array.from({ length: total }, (_, i) => (i < verse ? 100 : 0))
})

const open = () => selectChapter(place.value.chapter, { push: true, verse: place.value.verse })

function onPlay() {
  if (live.value) return toggleStickyPlay()
  const { chapter, verse } = place.value
  const loaded = chapter === selectedChapter.value
  open()
  // At once, while the tap still counts: a browser may refuse sound that starts later.
  if (loaded) playVerse(verse, { queue: true })
}
</script>

<style scoped>
.home-body { padding-bottom: calc(1rem + var(--player-room, 0px)); }
@media (min-width: 1024px) {
  /* The column stays in view between the header and the player, and its list scrolls. */
  .home-body {
    top: var(--quran-top, 0px);
    height: calc(100dvh - var(--quran-top, 0px) - var(--player-room, 0px));
    padding-bottom: 0;
  }
}
</style>
