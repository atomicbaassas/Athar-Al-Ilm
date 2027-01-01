<template>
  <!-- `contents` keeps the root out of flex layout: the trigger is teleported into the unified toolbar,
       and the mobile drawer is out-of-flow fixed so it adds zero blank rows above the ayahs. -->
  <aside class="contents">
    <Teleport defer to="#quran-surah-slot">
      <button
        type="button"
        class="athar-btn-secondary !h-11 !min-h-11 w-full !justify-between !px-3 text-sm"
        :aria-expanded="surahDrawerOpen ? 'true' : 'false'"
        aria-controls="quran-surah-drawer-panel"
        @click="surahDrawerOpen = !surahDrawerOpen"
      >
        <span class="min-w-0 truncate">
          {{ activeSurah ? `${selectedChapter}. ${activeSurah.name || activeSurah.englishname}` : t('quran.surahs') }}
        </span>
        <i class="pi pi-chevron-down text-xs" aria-hidden="true" :class="surahDrawerOpen ? 'rotate-180' : ''" />
      </button>
    </Teleport>

    <div
      v-if="surahDrawerOpen"
      class="fixed inset-0 z-[54] bg-black/25 backdrop-blur-0 lg:hidden"
      aria-hidden="true"
      @click="surahDrawerOpen = false"
    />

    <div
      id="quran-surah-drawer-panel"
      class="surah-panel"
      :class="surahDrawerOpen
        ? 'fixed inset-x-3 top-20 z-[55] rounded-2xl border border-divider bg-page p-3 shadow-xl lg:sticky lg:top-28 lg:z-auto lg:block lg:w-auto lg:flex-[1_1_280px] lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none'
        : 'hidden lg:block lg:w-auto lg:flex-[1_1_280px]'"
    >
      <div class="mb-2.5 flex items-center justify-between lg:mb-3">
        <h2 class="text-xl font-medium text-heading lg:text-2xl">{{ t('quran.surahs') }}</h2>
        <button
          type="button"
          class="inline-flex h-11 w-11 items-center justify-center rounded-full text-heading lg:hidden"
          :aria-label="t('quran.listClose')"
          :title="t('quran.listClose')"
          @click="surahDrawerOpen = false"
        >
          <i class="pi pi-times" aria-hidden="true" />
        </button>
      </div>

      <AtharLoader v-if="infoLoading" class="min-h-[45vh] lg:min-h-[calc(100vh-220px)]" :label="t('quran.loadingSurahs')" />
      <p v-else-if="infoError" role="alert" class="text-danger">{{ infoError }}</p>
      <ol v-else class="surahs max-h-[50vh] overflow-y-auto overscroll-contain border-t border-divider lg:max-h-[calc(100vh-240px)]">
        <li v-for="s in filteredSurahs" :key="s.chapter" class="border-b border-divider">
          <button
            type="button"
            class="flex w-full items-center gap-3 px-3 text-start"
            :class="selectedChapter === s.chapter
              ? 'my-0.5 min-h-[48px] rounded-xl border-s-2 border-highlight bg-panel/60 font-semibold text-heading'
              : 'min-h-[54px] rounded-xl border-s-2 border-transparent text-heading hover:bg-panel'"
            :aria-current="selectedChapter === s.chapter ? 'true' : undefined"
            @click="selectChapter(s.chapter)"
          >
            <span class="w-7 shrink-0 text-sm font-medium tabular-nums text-body">{{ s.chapter }}</span>
            <span class="min-w-0 flex-1 leading-[1.3]">
              <span class="block truncate text-sm font-medium">{{ s.name || s.englishname }}</span>
              <span class="block text-xs text-body">{{ verseCount(s) }} {{ t('quran.ayahs') }}</span>
            </span>
            <span class="shrink-0 font-arabic text-xl leading-[1.6]" dir="rtl" lang="ar">{{ s.arabicname }}</span>
          </button>
        </li>
        <li v-if="!filteredSurahs.length" class="py-4 text-faint">{{ t('quran.noSurahMatch') }}</li>
      </ol>

      <details class="mt-2 lg:mt-3">
        <summary class="flex min-h-11 cursor-pointer select-none items-center text-sm font-medium text-heading">
          {{ t('quran.juz') }} / {{ t('quran.page') }}
        </summary>
        <div class="mt-1 grid grid-cols-2 items-end gap-2">
          <label class="min-w-0 text-xs font-medium text-body">
            {{ t('quran.juz') }}
            <input
              v-model.number="jumpJuz"
              type="number"
              min="1"
              max="30"
              inputmode="numeric"
              class="athar-control !min-h-11 mt-1 block font-normal"
              @keydown.enter.prevent="goJuz"
            />
          </label>
          <label class="min-w-0 text-xs font-medium text-body">
            {{ t('quran.page') }}
            <input
              v-model.number="jumpPage"
              type="number"
              min="1"
              max="604"
              inputmode="numeric"
              class="athar-control !min-h-11 mt-1 block text-base font-normal"
              @keydown.enter.prevent="goPage"
            />
          </label>
        </div>
        <button
          type="button"
          class="athar-btn-secondary !h-11 mt-2 w-full !min-h-11"
          @click="applyJump"
        >{{ t('quran.jumpOpen') }}</button>
      </details>
    </div>
  </aside>
</template>

<script setup>
import { inject, onMounted, onUnmounted } from 'vue'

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

function applyJump() {
  if (jumpJuz.value) goJuz()
  else if (jumpPage.value) goPage()
}

function onKeydown(e) {
  if (e.key === 'Escape') surahDrawerOpen.value = false
}
onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
.surahs button { outline-offset: -3px; }
</style>
