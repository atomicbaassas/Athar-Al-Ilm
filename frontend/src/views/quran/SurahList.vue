<template>
  <!-- `contents` keeps the root out of flex layout: the trigger is teleported into the unified toolbar,
       and the mobile drawer is out-of-flow fixed so it adds zero blank rows above the ayahs. -->
  <aside class="contents">
    <Teleport defer to="#quran-surah-slot">
      <button
        type="button"
        class="athar-btn-secondary !h-11 !min-h-11 min-w-0 w-full !justify-between !px-3 text-sm"
        :aria-expanded="surahDrawerOpen ? 'true' : 'false'"
        aria-controls="quran-surah-drawer-panel"
        @click="surahDrawerOpen = !surahDrawerOpen"
      >
        <span class="min-w-0 truncate">
          {{ activeSurah ? `${selectedChapter}. ${surahTitle(activeSurah, locale)}` : t('quran.surahs') }}
        </span>
        <i class="pi pi-chevron-down text-xs" aria-hidden="true" :class="surahDrawerOpen ? 'rotate-180' : ''" />
      </button>
    </Teleport>

    <div
      v-if="surahDrawerOpen"
      class="fixed inset-0 z-[54] bg-black/25 lg:hidden"
      aria-hidden="true"
      @click="surahDrawerOpen = false"
    />

    <div
      id="quran-surah-drawer-panel"
      class="surah-panel"
      :class="surahDrawerOpen
        ? 'fixed inset-x-3 top-20 z-[55] rounded-card border border-divider bg-page p-3 shadow-xl lg:sticky lg:top-28 lg:z-auto lg:block lg:w-auto lg:flex-[1_1_280px] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
        : 'hidden lg:block lg:w-auto lg:flex-[1_1_280px]'"
    >
      <div class="mb-2 flex items-center justify-between gap-2 lg:mb-3">
        <h2 class="min-w-0 truncate text-lg font-medium text-heading">{{ t('quran.surahs') }}</h2>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-heading lg:hidden"
          :aria-label="t('quran.listClose')"
          :title="t('quran.listClose')"
          @click="surahDrawerOpen = false"
        >
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>

      <div class="mb-3 flex items-center gap-1 rounded-control bg-panel p-1" role="group" :aria-label="t('quran.surahs')">
        <button
          v-for="panel in PICKER_PANELS"
          :key="panel.key"
          type="button"
          class="min-h-11 min-w-0 flex-1 rounded-control px-2 text-sm font-medium"
          :class="activePanel === panel.key ? 'bg-card font-semibold text-heading shadow-xs' : 'text-body'"
          :aria-pressed="activePanel === panel.key ? 'true' : 'false'"
          @click="activePanel = panel.key"
        >
          {{ panel.label }}
        </button>
      </div>

      <template v-if="activePanel === 'surahs'">
        <div class="mb-2.5 flex min-w-0">
          <SearchBox v-model="surahSearchText" :label="t('quran.surahSearch')" />
        </div>
        <AtharLoader v-if="infoLoading" class="min-h-[45vh] lg:min-h-[calc(100vh-220px)]" :label="t('quran.loadingSurahs')" />
        <p v-else-if="infoError" role="alert" class="text-danger">{{ infoError }}</p>
        <ol v-else class="surahs max-h-[50vh] overflow-y-auto overscroll-contain border-t border-divider lg:max-h-[calc(100vh-280px)]">
          <li v-for="s in matchingSurahs" :key="s.chapter" class="border-b border-divider">
            <button
              type="button"
              class="flex min-h-[52px] w-full items-center gap-3 px-3 text-start"
              :class="selectedChapter === s.chapter
                ? 'my-0.5 rounded-control border-s-2 border-highlight bg-panel/60 font-semibold text-heading'
                : 'rounded-control border-s-2 border-transparent text-heading hover:bg-panel'"
              :aria-current="selectedChapter === s.chapter ? 'true' : undefined"
              @click="selectChapter(s.chapter)"
            >
              <span class="w-7 shrink-0 text-sm font-medium tabular-nums text-body">{{ s.chapter }}</span>
              <span class="min-w-0 flex-1 leading-[1.3]">
                <span class="block truncate text-sm font-medium">{{ surahTitle(s, locale) }}</span>
                <span class="block text-xs text-body">{{ verseCount(s) }} {{ t('quran.ayahs') }}</span>
              </span>
              <span v-if="locale !== 'ar'" class="shrink-0 font-arabic text-xl leading-[1.6]" dir="rtl" lang="ar">{{ s.arabicname }}</span>
            </button>
          </li>
          <li v-if="!matchingSurahs.length" class="py-4 text-body">{{ t('quran.noSurahMatch') }}</li>
        </ol>
      </template>

      <div v-else-if="activePanel === 'juz'" class="pt-1">
        <label class="block text-sm font-medium text-body" for="quran-jump-juz">{{ t('quran.juz') }}</label>
        <input
          id="quran-jump-juz"
          v-model.number="jumpJuz"
          type="number"
          min="1"
          max="30"
          inputmode="numeric"
          class="athar-control mt-1.5 block !min-h-11 w-full font-normal"
          @keydown.enter.prevent="goJuz"
        />
        <button
          type="button"
          class="athar-btn-secondary mt-3 !min-h-11 w-full"
          @click="goJuz"
        >{{ t('quran.goToJuz') }}</button>
      </div>

      <div v-else class="pt-1">
        <label class="block text-sm font-medium text-body" for="quran-jump-page">{{ t('quran.page') }}</label>
        <input
          id="quran-jump-page"
          v-model.number="jumpPage"
          type="number"
          min="1"
          max="604"
          inputmode="numeric"
          class="athar-control mt-1.5 block !min-h-11 w-full font-normal"
          @keydown.enter.prevent="goPage"
        />
        <button
          type="button"
          class="athar-btn-secondary mt-3 !min-h-11 w-full"
          @click="goPage"
        >{{ t('quran.goToPage') }}</button>
      </div>
    </div>
  </aside>
</template>

<script setup>
import { computed, inject, onMounted, onUnmounted, ref } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import { surahTitle } from '@/api/quran'

const {
  t,
  locale,
  jumpJuz,
  jumpPage,
  infoLoading,
  infoError,
  selectedChapter,
  surahDrawerOpen,
  verseCount,
  activeSurah,
  filteredSurahs,
  goJuz,
  goPage,
  selectChapter,
} = inject('quranReader')

const activePanel = ref('surahs')
const surahSearchText = ref('')
const PICKER_PANELS = computed(() => [
  { key: 'surahs', label: t('quran.surahs') },
  { key: 'juz', label: t('quran.juz') },
  { key: 'page', label: t('quran.page') },
])

// Case- and spacing-folded match (matches "Faatiha" too, and Arabic stays untouched).
const plain = (text) => String(text || '').toLowerCase().replace(/[\s'’`-]/g, '').replace(/([a-z])\1+/g, '$1')
const matchingSurahs = computed(() => {
  const needle = plain(surahSearchText.value)
  if (!needle) return filteredSurahs.value
  return filteredSurahs.value.filter((s) => (
    [s.chapter, s.name, s.englishname, s.arabicname].some((v) => plain(v).includes(needle))
  ))
})

function onKeydown(e) {
  if (e.key === 'Escape') surahDrawerOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.surahs button { outline-offset: -3px; }
</style>
