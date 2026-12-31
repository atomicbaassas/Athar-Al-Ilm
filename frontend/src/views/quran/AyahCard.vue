<template>
  <li :id="`ayah-${ayah.verse}`" class="scroll-mt-28 border-b border-divider" :class="small ? 'py-4' : 'pb-6 pt-[26px]'">
    <div class="flex items-start justify-between gap-5">
      <button
        v-if="modes.player"
        type="button"
        class="ayah-play"
        :class="playing ? 'ayah-play--on' : ''"
        :aria-label="`${playing ? t('quran.pauseAyah') : t('quran.playAyah')} ${selectedChapter}:${ayah.verse}`"
        @click="toggleAyah(ayah.verse)"
      >
        <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path v-if="playing" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
          <path v-else d="M8 5v14l11-7L8 5z" />
        </svg>
      </button>
      <p class="min-w-0 flex-1 break-words font-arabic leading-loose text-heading" :class="sizeClass" dir="rtl" lang="ar">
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
    </div>

    <p
      v-if="showTranslation && ayah.translation"
      class="break-words text-[18px]"
      :class="small ? 'mt-2' : 'mt-5'"
      :dir="translationLang === 'ar' ? 'rtl' : 'ltr'"
      :lang="translationLang"
    >
      {{ ayah.translation }}
    </p>

    <div class="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1 text-base">
      <span class="tabular-nums">{{ selectedChapter }}:{{ ayah.verse }}</span>
      <button v-if="modes.tafsir" type="button" class="ayah-link" :aria-expanded="tafsirOpen" @click="toggleTafsir">
        {{ tafsirOpen ? t('quran.tafsir.hide') : t('quran.tafsir.show') }}
      </button>
      <button type="button" class="ayah-link" @click="copyShare(ayah.verse)">{{ t('quran.share') }}</button>
    </div>

    <MemoriseOffer
      v-if="experience === 'practice' && auth.isLoggedIn && practiceCleared[`${selectedChapter}:${ayah.verse}`]"
      :key="selectedChapter"
      :surah="selectedChapter"
      :ayah="ayah.verse"
    />

    <div v-if="modes.tafsir && tafsirOpen" class="mt-3 rounded-lg bg-panel p-4">
      <p class="mb-2 font-medium text-heading">{{ t('quran.tafsir.label') }} · {{ tafsirName }}</p>
      <AtharLoader v-if="tafsirIsLoading(ayah.verse)" class="!py-4" :label="t('quran.tafsir.loading')" />
      <p v-else-if="tafsirText(ayah.verse)" class="font-arabic text-lg leading-loose" dir="rtl" lang="ar">
        {{ tafsirText(ayah.verse) }}
      </p>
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
const small = computed(() => modes.compact || experience.value === 'listen')
// Reading follows the A−/A+ choice; the middle step is the design's size.
const sizeClass = computed(() => {
  if (small.value) return 'text-[clamp(24px,2.4vw,32px)]'
  if (experience.value !== 'read') return 'text-[clamp(28px,3vw,42px)]'
  return ['text-[clamp(24px,2.4vw,34px)]', 'text-[clamp(28px,3vw,42px)]', 'text-[clamp(34px,3.6vw,52px)]'][quranArSize.value]
})

// Tafsir opens only when asked for.
const tafsirOpen = ref(false)
function toggleTafsir() {
  tafsirOpen.value = !tafsirOpen.value
  if (tafsirOpen.value) loadTafsir(props.ayah.verse)
}
</script>

<style scoped>
.ayah-play {
  @apply inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-card text-heading;
  border: 1px solid rgb(var(--strong));
}
.ayah-play--on {
  @apply border-highlight bg-highlight text-on-highlight;
}
.ayah-link {
  @apply min-h-11 min-w-11 font-medium text-heading underline underline-offset-4;
}
.quran-word {
  transition: color 0.12s ease, background-color 0.12s ease;
}

@media (prefers-reduced-motion: reduce) {
  .quran-word {
    transition: none;
  }
}
</style>
