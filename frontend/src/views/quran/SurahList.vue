<!--
  The surah picker: a search that also takes a place such as 2:255, and a filter for Surahs, Juz or Pages.
  On phones it is part of the Quran's home screen (QuranHome.vue) and, `in-sheet`, the sheet over the
  reader (ReaderBar.vue); from 1024px the column beside the reader. The page provides `quranReader`.
-->
<template>
  <div ref="root" class="flex min-h-0 flex-1 flex-col gap-3">
    <!-- In the sheet the search stays in view while the surahs scroll. -->
    <div class="flex min-w-0 gap-3" :class="inSheet ? 'sticky top-0 z-10 bg-page pb-1 pt-2 lg:bg-panel' : ''">
      <SearchBox v-model="searchText" :label="t('quran.surahSearchPlace')" @keydown.enter="openPlace" />
      <FilterSheet :groups="groups" />
    </div>

    <button
      v-if="place"
      type="button"
      data-place
      class="flex min-h-[52px] w-full shrink-0 items-center gap-3 rounded-control border border-field bg-card px-3 text-start font-medium text-heading"
      @click="openPlace"
    >
      <span class="min-w-0 flex-1 truncate">{{ t('quran.surahVerse', { surah: placeName, n: place.verse }) }}</span>
      <i class="pi pi-arrow-right text-sm rtl:rotate-180" aria-hidden="true" />
    </button>

    <template v-if="activePanel === 'surahs'">
      <AtharLoader v-if="infoLoading" class="min-h-[45vh]" :label="t('quran.loadingSurahs')" />
      <p v-else-if="infoError" role="alert" class="text-danger">{{ infoError }}</p>
      <ol v-else class="surahs border-t border-divider lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
        <li v-for="s in matchingSurahs" :key="s.chapter" class="border-b border-divider">
          <button
            type="button"
            :data-surah="s.chapter"
            class="flex min-h-[68px] w-full items-center gap-[13px] text-start hover:bg-panel lg:min-h-16 lg:px-3"
            :class="selectedChapter === s.chapter ? 'lg:bg-now' : ''"
            :aria-current="selectedChapter === s.chapter ? 'true' : undefined"
            @click="choose(s.chapter)"
          >
            <ArchNumber :n="s.chapter" :current="selectedChapter === s.chapter" />
            <span class="min-w-0 flex-1 leading-[1.4]">
              <span v-if="locale === 'ar'" class="block font-arabic text-xl/[1.7] text-heading">{{ surahTitle(s, locale) }}</span>
              <span v-else class="block font-medium leading-[1.35] text-heading">{{ surahTitle(s, locale) }}</span>
              <span class="block text-xs text-body">
                <!-- The meaning of the name is English, and the column beside the reader is narrow. -->
                <span v-if="locale === 'en' && s.englishname" class="lg:hidden">{{ s.englishname }}, </span>{{ t('quran.ayahCount', { count: verseCount(s) }) }}
              </span>
            </span>
            <span v-if="locale !== 'ar'" class="shrink-0 font-arabic text-2xl/[1.8] text-heading" dir="rtl" lang="ar">{{ s.arabicname }}</span>
          </button>
        </li>
        <li v-if="!matchingSurahs.length && !place" class="py-4 text-body">{{ t('quran.noSurahMatch') }}</li>
      </ol>
    </template>

    <div v-else-if="activePanel === 'juz'">
      <label class="block text-sm font-medium text-body" :for="`${id}-juz`">{{ t('quran.juz') }}</label>
      <input
        :id="`${id}-juz`"
        data-jump="juz"
        v-model.number="jumpJuz"
        type="number"
        min="1"
        max="30"
        inputmode="numeric"
        class="athar-control mt-1.5 block !min-h-11 w-full font-normal"
        @keydown.enter.prevent="jump(goJuz, JUMPS.juz)"
      />
      <button type="button" class="athar-btn-secondary mt-3 !min-h-11 w-full" @click="jump(goJuz, JUMPS.juz)">{{ t('quran.goToJuz') }}</button>
    </div>

    <div v-else>
      <label class="block text-sm font-medium text-body" :for="`${id}-page`">{{ t('quran.page') }}</label>
      <input
        :id="`${id}-page`"
        data-jump="page"
        v-model.number="jumpPage"
        type="number"
        min="1"
        max="604"
        inputmode="numeric"
        class="athar-control mt-1.5 block !min-h-11 w-full font-normal"
        @keydown.enter.prevent="jump(goPage, JUMPS.page)"
      />
      <button type="button" class="athar-btn-secondary mt-3 !min-h-11 w-full" @click="jump(goPage, JUMPS.page)">{{ t('quran.goToPage') }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, onMounted, ref, useId } from 'vue'
import ArchNumber from '@/components/common/ArchNumber.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import FilterSheet from '@/components/common/FilterSheet.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import { surahTitle } from '@/api/quran'
import { parsePlace } from './useQuranNavigation'

const props = defineProps({ inSheet: { type: Boolean, default: false } })
/** A surah or place was opened. */
const emit = defineEmits(['chosen'])
const id = useId()
const root = ref(null)

const {
  t,
  locale,
  jumpJuz,
  jumpPage,
  infoLoading,
  infoError,
  selectedChapter,
  verseCount,
  surahs,
  goJuz,
  goPage,
  jumpToLocation,
  selectChapter,
  onList,
} = inject('quranReader')

const activePanel = ref('surahs')
const searchText = ref('')
const groups = computed(() => [{ label: t('quran.listBy'), model: activePanel, off: 'surahs', options: [
  { value: 'surahs', label: t('quran.surahs') },
  { value: 'juz', label: t('quran.juz') },
  { value: 'page', label: t('quran.pages') },
] }])

// Case- and spacing-folded match (matches "Faatiha" too, and Arabic stays untouched).
const plain = (text) => String(text || '').toLowerCase().replace(/[\s'’`-]/g, '').replace(/([a-z])\1+/g, '$1')
const matchingSurahs = computed(() => {
  const needle = plain(searchText.value)
  if (!needle) return surahs.value
  return surahs.value.filter((s) => (
    [s.chapter, s.name, s.englishname, s.arabicname].some((v) => plain(v).includes(needle))
  ))
})

const place = computed(() => parsePlace(searchText.value, surahs.value))
const placeName = computed(() => surahTitle(surahs.value.find((s) => s.chapter === place.value?.chapter), locale.value))

function openPlace() {
  if (!place.value) return
  jumpToLocation(place.value.chapter, place.value.verse)
  searchText.value = ''
  emit('chosen')
}

function choose(chapter) {
  selectChapter(chapter, { push: Boolean(onList?.()) })
  emit('chosen')
}

const JUMPS = { juz: jumpJuz, page: jumpPage }
// Going to a juz or page empties its box; a number that does not exist stays.
function jump(go, number) {
  if (!number.value) return
  go()
  if (!number.value) emit('chosen')
}

// The sheet opens on the surah being read.
onMounted(() => {
  if (props.inSheet) root.value.querySelector('[aria-current="true"]')?.scrollIntoView?.({ block: 'center' })
})
</script>

<style scoped>
.surahs button { outline-offset: -3px; }
</style>
