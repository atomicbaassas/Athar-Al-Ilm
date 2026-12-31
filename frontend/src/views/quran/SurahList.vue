<template>
  <aside class="relative w-full min-w-0 lg:w-auto lg:flex-[1_1_280px]">
    <button
      type="button"
      class="athar-btn-secondary w-full !justify-between lg:hidden"
      :aria-expanded="surahDrawerOpen"
      @click="surahDrawerOpen = !surahDrawerOpen"
    >
      <span class="truncate">
        {{ activeSurah ? `${selectedChapter}. ${activeSurah.name || activeSurah.englishname}` : t('quran.surahs') }}
      </span>
      <i class="pi pi-chevron-down text-sm transition-transform" :class="surahDrawerOpen ? 'rotate-180' : ''" aria-hidden="true" />
    </button>

    <div
      v-if="surahDrawerOpen"
      class="fixed inset-0 z-30 bg-black/20 lg:hidden"
      aria-hidden="true"
      @click="surahDrawerOpen = false"
    />

    <div
      class="lg:sticky lg:top-4"
      :class="surahDrawerOpen
        ? 'absolute inset-x-0 top-full z-50 mt-1 rounded-lg border border-divider bg-page p-3 shadow-xl lg:border-0 lg:p-0 lg:shadow-none'
        : 'hidden lg:block'"
    >
      <h2 class="mb-3 text-[22px] font-medium text-heading">{{ t('quran.surahs') }}</h2>

      <AtharLoader v-if="infoLoading" class="min-h-[55vh] lg:min-h-[calc(100vh-220px)]" :label="t('quran.loadingSurahs')" />
      <p v-else-if="infoError" role="alert" class="text-danger">{{ infoError }}</p>
      <ol v-else class="surahs max-h-[55vh] overflow-y-auto overscroll-contain lg:max-h-[calc(100vh-220px)]">
        <li v-for="s in filteredSurahs" :key="s.chapter" class="border-b border-divider">
          <button
            type="button"
            class="flex w-full items-center gap-3.5 px-6 text-start"
            :class="selectedChapter === s.chapter
              ? 'my-1 min-h-[54px] rounded-full bg-highlight text-on-highlight'
              : 'min-h-[62px] text-heading hover:text-link-hover'"
            :aria-current="selectedChapter === s.chapter ? 'true' : undefined"
            @click="selectChapter(s.chapter)"
          >
            <span class="w-6 shrink-0 font-medium tabular-nums">{{ s.chapter }}</span>
            <span class="min-w-0 flex-1 leading-[1.35]">
              <span class="block truncate font-medium">{{ s.name || s.englishname }}</span>
              <span class="block text-[15px]" :class="selectedChapter === s.chapter ? '' : 'text-body'">{{ verseCount(s) }} {{ t('quran.ayahs') }}</span>
            </span>
            <span class="shrink-0 font-arabic text-xl leading-[1.8]" dir="rtl" lang="ar">{{ s.arabicname }}</span>
          </button>
        </li>
        <li v-if="!filteredSurahs.length" class="py-4 text-faint">{{ t('quran.noSurahMatch') }}</li>
      </ol>

      <details class="mt-3">
        <summary class="flex min-h-11 cursor-pointer select-none items-center font-medium text-heading">
          {{ t('quran.juz') }} / {{ t('quran.page') }}
        </summary>
        <div class="mt-1 grid grid-cols-2 gap-2">
          <label class="min-w-0 font-medium text-heading">
            {{ t('quran.juz') }}
            <input
              v-model.number="jumpJuz"
              type="number"
              min="1"
              max="30"
              inputmode="numeric"
              class="athar-control mt-1.5 block font-normal"
              @keydown.enter.prevent="goJuz"
            />
          </label>
          <label class="min-w-0 font-medium text-heading">
            {{ t('quran.page') }}
            <input
              v-model.number="jumpPage"
              type="number"
              min="1"
              max="604"
              inputmode="numeric"
              class="athar-control mt-1.5 block font-normal"
              @keydown.enter.prevent="goPage"
            />
          </label>
        </div>
      </details>
    </div>
  </aside>
</template>

<script setup>
import { inject } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'

const {
  t,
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
</script>

<style scoped>
/* No line directly above the chosen pill. */
.surahs li:has(+ li [aria-current]) {
  border-bottom-color: transparent;
}
.surahs button {
  outline-offset: -3px;
}
</style>
