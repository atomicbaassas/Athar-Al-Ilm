<template>
  <li
    :id="`ayah-${ayah.verse}`"
    class="ayah-row scroll-mt-28 border-b border-divider py-4 last:border-b-0 sm:py-6"
    :class="{ 'ayah-row--current': currentAyah }"
  >
    <!-- One quiet reference + action strip above the line (no stacked boxes of controls). -->
    <div class="mb-3.5 flex items-center justify-between gap-2">
      <span class="text-sm font-medium tabular-nums text-body" dir="ltr">{{ selectedChapter }}:{{ ayah.verse }}</span>

      <div class="flex shrink-0 items-center gap-1">
        <button
          v-if="modes.tafsir"
          type="button"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium"
          :class="tafsirOpen ? 'bg-panel text-heading' : 'text-body hover:bg-panel hover:text-heading'"
          :aria-expanded="tafsirOpen"
          @click="toggleTafsir"
        >
          {{ t('quran.tafsir.label') }}
          <i :class="['pi text-xs transition-transform', tafsirOpen ? 'pi-chevron-up' : 'pi-chevron-down']" aria-hidden="true" />
        </button>

        <button
          type="button"
          class="ayah-icon-btn text-body hover:text-heading"
          :aria-label="t('quran.share')"
          :title="t('quran.share')"
          @click="copyShare(ayah.verse)"
        >
          <i class="pi pi-share-alt text-base" aria-hidden="true" />
        </button>

        <button
          v-if="modes.player"
          type="button"
          class="ayah-icon-btn"
          :class="playing ? 'bg-highlight text-on-highlight' : 'border border-field text-heading hover:bg-panel'"
          :aria-label="`${playing ? t('quran.pauseAyah') : t('quran.playAyah')} ${selectedChapter}:${ayah.verse}`"
          :title="playing ? t('quran.pauseAyah') : t('quran.playAyah')"
          @click="toggleAyah(ayah.verse)"
        >
          <svg class="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path v-if="playing" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            <path v-else d="M8 5v14l11-7L8 5z" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Full width Arabic: no side button stealing reading measure on a phone. -->
    <p class="ayah-arabic break-words font-arabic text-heading" :class="sizeClass" dir="rtl" lang="ar">
      <template v-if="modes.wordSync && modes.player && ayah.words.length">
        <span
          v-for="(word, wi) in ayah.words"
          :key="`${ayah.verse}-${wi}`"
          class="quran-word inline rounded px-0.5"
          :class="wordClass(ayah.verse, wi + 1)"
        >{{ word }}{{ wi < ayah.words.length - 1 ? ' ' : '' }}</span>
      </template>
      <template v-else>{{ ayah.arabic }}</template>
    </p>

    <p
      v-if="showTranslation && ayah.translation"
      class="mt-3.5 break-words text-base leading-[1.72] text-body"
      :dir="translationLang === 'ar' ? 'rtl' : 'ltr'"
      :lang="translationLang"
    >
      {{ ayah.translation }}
    </p>

    <MemoriseOffer
      v-if="experience === 'practice' && auth.isLoggedIn && practiceCleared[`${selectedChapter}:${ayah.verse}`]"
      :key="selectedChapter"
      :surah="selectedChapter"
      :ayah="ayah.verse"
    />

    <div v-if="modes.tafsir && tafsirOpen" class="mt-4 rounded-xl border-s-2 border-highlight bg-panel p-4 sm:p-5">
      <p class="mb-2 text-xs font-semibold text-body">{{ t('quran.tafsir.label') }} · {{ tafsirName }}</p>
      <AtharLoader v-if="tafsirIsLoading(ayah.verse)" class="!py-4" :label="t('quran.tafsir.loading')" />
      <p v-else-if="tafsirText(ayah.verse)" class="tafsir-arabic font-arabic" dir="rtl" lang="ar">
        {{ tafsirText(ayah.verse) }}
      </p>
      <p v-else class="text-sm text-body">{{ t('quran.tafsir.error') }}</p>
    </div>
  </li>
</template>

<script setup>
import { computed, inject, ref } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { useAuthStore } from '@/stores/auth'
import MemoriseOffer from './MemoriseOffer.vue'

const {
  t,
  modes,
  experience,
  translationLang,
  showTranslation,
  playingVerse,
  isPlaying,
  selectedChapter,
  quranArSize,
  tafsirName,
  wordClass,
  tafsirText,
  tafsirIsLoading,
  copyShare,
  toggleAyah,
  loadTafsir,
  practiceCleared,
} = inject('quranReader')
const auth = useAuthStore()

const props = defineProps({ ayah: { type: Object, required: true } })

const playing = computed(() => playingVerse.value === props.ayah.verse && isPlaying.value)
const currentAyah = computed(() => playingVerse.value === props.ayah.verse)
const small = computed(() => modes.compact || experience.value === 'listen')
const sizeClass = computed(() => {
  if (small.value) return 'ayah-arabic--compact'
  if (experience.value !== 'read') return 'ayah-arabic--medium'
  return ['ayah-arabic--s0', 'ayah-arabic--s1', 'ayah-arabic--s2'][quranArSize.value] || 'ayah-arabic--s1'
})

// Tafsir opens only when asked for.
const tafsirOpen = ref(false)
function toggleTafsir() {
  tafsirOpen.value = !tafsirOpen.value
  if (tafsirOpen.value) loadTafsir(props.ayah.verse)
}
</script>

<style scoped>
.ayah-row--current {
  margin-inline: -10px;
  padding-inline: 10px;
  border-radius: 14px;
  background: rgb(var(--highlight) / 0.1);
}
.ayah-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors;
}
.ayah-arabic { line-height: 2.15; text-align: right; }
.ayah-arabic--compact { font-size: clamp(24px, 6.3vw, 30px); line-height: 2.05; }
.ayah-arabic--medium { font-size: clamp(27px, 7.2vw, 35px); }
.ayah-arabic--s0 { font-size: clamp(24px, 6.4vw, 32px); }
.ayah-arabic--s1 { font-size: clamp(28px, 7.6vw, 38px); }
.ayah-arabic--s2 { font-size: clamp(34px, 9vw, 48px); }

/* Tafsir in Amiri needs at least ~24px to read comfortably (Amiri draws small at body sizes). */
.tafsir-arabic { font-size: 1.5rem; line-height: 2.15; color: rgb(var(--heading)); }

.quran-word {
  transition: color 0.12s ease, background-color 0.12s ease;
}

@media (prefers-reduced-motion: reduce) {
  .quran-word { transition: none; }
}
</style>
