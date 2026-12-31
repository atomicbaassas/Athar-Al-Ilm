<template>
  <aside class="relative lg:col-span-4 xl:col-span-3">
    <button
      type="button"
      class="lg:hidden w-full min-h-12 inline-flex items-center justify-between gap-3 rounded-xl
             border border-divider bg-card px-4 text-sm font-semibold text-heading"
      :aria-expanded="surahDrawerOpen"
      @click="surahDrawerOpen = !surahDrawerOpen"
    >
      <span class="truncate">
        {{ activeSurah
          ? `${selectedChapter}. ${activeSurah.englishname || activeSurah.name}`
          : t('quran.surahs') }}
      </span>
      <svg class="w-4 h-4 shrink-0 transition-transform" :class="surahDrawerOpen ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M6 9l6 6 6-6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>

    <div
      v-if="surahDrawerOpen"
      class="lg:hidden fixed inset-0 z-30 bg-black/20"
      aria-hidden="true"
      @click="surahDrawerOpen = false"
    />

    <div
      class="border border-divider rounded-2xl overflow-hidden bg-card lg:bg-panel lg:sticky lg:top-28"
      :class="surahDrawerOpen
        ? 'absolute z-40 inset-x-0 top-full mt-1 max-h-[min(70vh,28rem)] shadow-xl block'
        : 'hidden lg:block'"
    >
      <div class="px-3 py-2.5 border-b border-divider bg-card">
        <p class="text-xs font-semibold uppercase tracking-wide text-faint px-1">{{ t('quran.surahs') }}</p>
        <details class="mt-2 group">
          <summary class="cursor-pointer select-none text-xs font-medium text-body px-1 py-1 hover:text-body">
            {{ t('quran.juz') }} / {{ t('quran.page') }}
          </summary>
          <div class="mt-2 grid grid-cols-2 gap-2">
            <label class="min-w-0 flex flex-col gap-1">
              <span class="sr-only">{{ t('quran.juz') }}</span>
              <input
                v-model.number="jumpJuz"
                type="number"
                min="1"
                max="30"
                inputmode="numeric"
                :placeholder="t('quran.juz')"
                class="athar-control text-sm min-h-11"
                @keydown.enter.prevent="goJuz"
              />
            </label>
            <label class="min-w-0 flex flex-col gap-1">
              <span class="sr-only">{{ t('quran.page') }}</span>
              <input
                v-model.number="jumpPage"
                type="number"
                min="1"
                max="604"
                inputmode="numeric"
                :placeholder="t('quran.page')"
                class="athar-control text-sm min-h-11"
                @keydown.enter.prevent="goPage"
              />
            </label>
          </div>
        </details>
      </div>
      <div v-if="infoLoading" class="p-4 space-y-2">
        <div v-for="n in 8" :key="n" class="h-10 rounded-lg bg-track animate-pulse" />
      </div>
      <div v-else-if="infoError" class="p-4 text-sm text-danger">{{ infoError }}</div>
      <ul v-else class="max-h-[55vh] lg:max-h-[70vh] overflow-y-auto overscroll-contain divide-y divide-divider">
        <li v-for="s in filteredSurahs" :key="s.chapter">
          <button
            type="button"
            class="w-full text-start px-4 py-3 min-h-12 flex items-center gap-3 hover:bg-card transition-colors touch-manipulation"
            :class="selectedChapter === s.chapter ? 'bg-highlight text-on-highlight' : 'text-body'"
            @click="selectChapter(s.chapter)"
          >
            <span
              class="w-8 h-8 rounded-lg text-xs font-semibold flex items-center justify-center shrink-0"
              :class="selectedChapter === s.chapter ? 'bg-navy text-on-navy' : 'bg-card border border-divider text-body'"
            >
              {{ s.chapter }}
            </span>
            <span class="min-w-0 flex-1">
              <span class="block text-sm font-semibold truncate">{{ s.englishname || s.name }}</span>
              <span class="block text-xs text-faint truncate font-arabic" dir="rtl">{{ s.arabicname }}</span>
            </span>
            <span class="text-xs text-faint shrink-0 tabular-nums">{{ verseCount(s) }}</span>
          </button>
        </li>
        <li v-if="!filteredSurahs.length" class="p-4 text-sm text-faint">
          {{ t('quran.noSurahMatch') }}
        </li>
      </ul>
    </div>
  </aside>
</template>

<script setup>
import { inject } from 'vue'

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
