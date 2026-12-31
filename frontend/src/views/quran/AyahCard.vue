<template>
  <article
    v-if="experience === 'read'"
    :id="`ayah-${ayah.verse}`"
    class="athar-card flex flex-col !p-0 overflow-hidden scroll-mt-28"
    :class="playingVerse === ayah.verse ? 'ring-2 ring-focus' : ''"
  >
    <header class="flex items-center justify-between gap-3 border-b border-divider px-4 py-2.5 sm:px-6">
      <span class="text-sm font-semibold tabular-nums text-heading">{{ selectedChapter }}:{{ ayah.verse }}</span>
      <button type="button" class="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-body hover:text-heading" @click="copyShare(ayah.verse)">
        <i class="pi pi-share-alt" aria-hidden="true" />
        {{ t('quran.share') }}
      </button>
    </header>

    <div class="space-y-5 px-4 py-6 sm:px-6">
      <p class="font-arabic leading-[2.1] text-heading text-end break-words" :class="quranSizeClass" dir="rtl" lang="ar">
        {{ ayah.arabic }}
      </p>
      <section v-if="showTranslation && ayah.translation" class="space-y-2 border-t border-divider pt-5">
        <h4 class="text-xs font-semibold uppercase tracking-wide text-body">{{ t('quran.translation') }}</h4>
        <p class="text-base leading-relaxed text-heading break-words" :dir="translationLang === 'ar' ? 'rtl' : 'ltr'" :lang="translationLang">
          {{ ayah.translation }}
        </p>
      </section>
    </div>

    <details v-if="modes.tafsir" class="group border-t border-divider" @toggle="onTafsirToggle(ayah.verse, $event)">
      <summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-heading hover:bg-panel sm:px-6 [&::-webkit-details-marker]:hidden">
        {{ t('quran.tafsir.label') }}
        <i class="pi pi-chevron-down text-xs transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div class="px-4 pb-5 pt-1 sm:px-6">
        <p v-if="tafsirIsLoading(ayah.verse)" class="text-sm text-body">{{ t('quran.tafsir.loading') }}</p>
        <p v-else-if="tafsirText(ayah.verse)" class="font-arabic text-sm sm:text-base leading-loose text-body text-end" dir="rtl" lang="ar">{{ tafsirText(ayah.verse) }}</p>
      </div>
    </details>

    <footer v-if="modes.player" class="mt-auto border-t border-divider bg-panel px-4 py-3 sm:px-6">
      <button type="button" class="athar-btn-secondary gap-2" @click="toggleAyah(ayah.verse)">
        <i :class="['pi text-xs', playingVerse === ayah.verse && isPlaying ? 'pi-pause' : 'pi-play']" aria-hidden="true" />
        {{ playingVerse === ayah.verse && isPlaying ? t('quran.pauseAyah') : t('quran.playAyah') }}
      </button>
    </footer>
  </article>
  <article
    v-else
    :id="`ayah-${ayah.verse}`"
    class="ayah-card rounded-xl scroll-mt-28"
    :class="[
      experience === 'listen' || modes.compact ? 'px-3 py-2.5 sm:px-4' : 'px-4 py-3.5 sm:px-5 sm:py-4',
      experience === 'listen' ? 'ayah-card--listen' : '',
      experience === 'learn' ? 'ayah-card--learn border border-transparent' : 'border border-transparent',
      playingVerse === ayah.verse
        ? 'ayah-card--active bg-panel'
        : 'bg-card/70 hover:bg-card',
    ]"
  >
    <div class="flex items-center justify-between gap-3 mb-2">
      <span class="text-xs font-semibold text-faint tabular-nums">
        {{ selectedChapter }}:{{ ayah.verse }}
      </span>
      <div class="flex items-center gap-0.5">
        <button
          type="button"
          class="text-xs text-faint hover:text-heading px-2 min-h-11 opacity-70 hover:opacity-100"
          @click="copyShare(ayah.verse)"
        >
          {{ t('quran.share') }}
        </button>
        <button
          v-if="modes.player"
          type="button"
          class="inline-flex items-center justify-center min-h-11 min-w-11 w-11 h-11 rounded-full transition-colors touch-manipulation"
          :class="playingVerse === ayah.verse && isPlaying
              ? 'bg-navy text-on-navy'
              : 'text-body hover:bg-panel hover:text-heading'"
          :aria-label="playingVerse === ayah.verse && isPlaying ? t('quran.pauseAyah') : t('quran.playAyah')"
          @click="toggleAyah(ayah.verse)"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path v-if="playingVerse === ayah.verse && isPlaying" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            <path v-else d="M8 5v14l11-7L8 5z" />
          </svg>
        </button>
      </div>
    </div>

    <p
      class="font-arabic leading-[2.05] text-heading text-end mb-3 break-words"
      :class="experience === 'listen' || modes.compact ? 'text-xl sm:text-2xl' : 'text-[1.65rem] sm:text-3xl'"
      dir="rtl"
      lang="ar"
    >
      <template v-if="modes.wordSync && modes.player && ayah.words.length">
        <span
          v-for="(word, wi) in ayah.words"
          :key="`${ayah.verse}-${wi}`"
          class="quran-word inline rounded-sm px-0.5"
          :class="wordClass(ayah.verse, wi + 1)"
        >{{ word }}{{ wi < ayah.words.length - 1 ? ' ' : '' }}</span>
      </template>
      <template v-else>{{ ayah.arabic }}</template>
    </p>

    <p
      v-if="showTranslation && ayah.translation"
      class="text-sm sm:text-base text-body leading-relaxed break-words"
      :class="experience === 'learn' ? 'font-medium' : ''"
      dir="ltr"
      :lang="translationLang"
    >
      {{ ayah.translation }}
    </p>

    <div
      v-if="modes.tafsir"
      class="mt-3 pt-3 border-t border-divider"
    >
      <p class="text-sm font-medium text-heading mb-1">
        {{ t('quran.tafsir.label') }} · {{ tafsirName }}
      </p>
      <p v-if="tafsirIsLoading(ayah.verse)" class="text-sm text-faint">
        {{ t('quran.tafsir.loading') }}
      </p>
      <p v-else-if="tafsirText(ayah.verse)" class="text-sm text-body leading-relaxed font-arabic" dir="rtl" lang="ar">
        {{ tafsirText(ayah.verse) }}
      </p>
      <button
        v-else
        type="button"
        class="inline-flex min-h-11 items-center text-sm font-semibold text-heading hover:underline"
        @click="loadTafsir(ayah.verse)"
      >
        {{ t('quran.tafsir.show') }}
      </button>
    </div>
  </article>
</template>

<script setup>
import { inject } from 'vue'

const {
  t,
  modes,
  experience,
  translationLang,
  showTranslation,
  playingVerse,
  isPlaying,
  tafsirName,
  quranSizeClass,
  selectedChapter,
  copyShare,
  wordClass,
  tafsirText,
  tafsirIsLoading,
  onTafsirToggle,
  toggleAyah,
  loadTafsir,
} = inject('quranReader')

defineProps({ ayah: { type: Object, required: true } })
</script>

<style scoped>
.ayah-card {
  transition: border-color 0.25s ease, background-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease;
}

.ayah-card--learn {
  border-inline-start-width: 3px;
  border-inline-start-color: rgba(11, 61, 46, 0.25);
}

.ayah-card--listen {
  background: #fbfcfb;
}

.ayah-card--active {
  box-shadow: none;
}

.quran-word {
  transition: color 0.12s ease, background-color 0.12s ease;
}

@media (prefers-reduced-motion: reduce) {
  .ayah-card,
  .quran-word {
    transition: none;
  }
}
</style>
