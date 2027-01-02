<!-- Pattern: Detail / practice focus -->
<template>
  <section class="mx-auto w-full max-w-3xl space-y-4">
    <!-- One slim session progress bar (not a nested card box) -->
    <div class="space-y-1.5 rounded-card bg-panel px-4 py-2.5">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <h3 class="text-lg font-medium text-heading">{{ t('quran.practiceTarget', { n: targetNumber }) }}</h3>
        <span class="text-xs tabular-nums text-body">{{ clearedCount }} / {{ ayahs.length }} {{ t('quran.ayahs') }}</span>
      </div>
      <ProgressBar :value="practiceProgressPercent" :label="t('quran.practiceClearedHint')" />
    </div>

    <!-- ONE focus card: ayah + feedback + mic/play/replay + prev/next together above the floating dock -->
    <article v-if="targetAyah" ref="targetCardRef" class="target-card athar-card !p-4 space-y-3 sm:!p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-sm font-medium tabular-nums text-body" dir="ltr">{{ selectedChapter }}:{{ targetNumber }}</span>
        <span v-if="targetCleared" class="inline-flex items-center gap-1 text-xs font-medium text-heading">
          <i class="pi pi-check text-xs" aria-hidden="true" />
          {{ t('quran.practiceClearedHint') }}
        </span>
      </div>

      <p class="practice-arabic break-words font-arabic text-heading" dir="rtl" lang="ar">
        <template v-if="targetAyah.words && targetAyah.words.length">
          <template v-for="(word, wi) in targetAyah.words" :key="`${targetNumber}-${wi}`">
            <span
              class="quran-word inline rounded-control transition-colors"
              :class="wordClass(targetNumber, wi + 1)"
            >{{ word }}</span>{{ wi < targetAyah.words.length - 1 ? ' ' : '' }}
          </template>
        </template>
        <template v-else>{{ targetAyah.arabic }}</template>
      </p>

      <p
        v-if="showTranslation && targetAyah.translation"
        class="break-words text-base leading-relaxed text-body"
        :dir="translationLang === 'ar' ? 'rtl' : 'ltr'"
        :lang="translationLang"
      >
        {{ targetAyah.translation }}
      </p>

      <div v-if="practicePhase === 'recording'" class="pt-1">
        <div
          class="h-1.5 w-full overflow-hidden rounded-full bg-track"
          role="progressbar"
          :aria-label="t('quran.practice.level')"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="levelPercent"
        >
          <div class="h-full rounded-full bg-coral transition-[width]" :style="{ width: `${levelPercent}%` }" />
        </div>
      </div>

      <p class="text-sm font-medium text-heading" role="status" aria-live="polite">{{ practiceStatusText }}</p>
      <p v-if="practiceError" class="rounded-control bg-danger-bg px-3 py-2 text-sm text-danger" role="alert">{{ practiceError }}</p>

      <!-- Main voice turn actions directly inside the target card -->
      <div class="flex flex-wrap items-center gap-2 border-t border-divider pt-3">
        <button
          v-if="practicePhase === 'recording'"
          type="button"
          class="athar-btn-main min-h-11 flex-1 !px-4 text-sm sm:flex-none"
          @click="togglePracticeRecord()"
        >
          <i class="pi pi-stop text-sm" aria-hidden="true" />
          {{ t('quran.practice.stopRecord') }}
        </button>
        <button
          v-else-if="phaseAllowsRecord"
          type="button"
          class="athar-btn-main min-h-11 flex-1 !px-4 text-sm sm:flex-none"
          @click="recordTarget"
        >
          <i class="pi pi-microphone text-sm" aria-hidden="true" />
          {{ t('quran.practice.record') }}
        </button>
        <button
          v-else
          type="button"
          class="athar-btn-main min-h-11 flex-1 !px-4 text-sm sm:flex-none"
          :disabled="phaseIsBusy"
          @click="playTargetModel"
        >
          <i class="pi pi-play text-sm" aria-hidden="true" />
          {{ t('quran.playAyah') }}
        </button>

        <button
          v-if="practicePhase !== 'idle'"
          type="button"
          class="athar-btn-secondary min-h-11 !px-4 text-sm"
          :disabled="practicePhase === 'recording' || practicePhase === 'checking'"
          @click="replayTarget"
        >
          <i class="pi pi-replay text-sm" aria-hidden="true" />
          {{ t('quran.practice.replay') }}
        </button>
      </div>

      <!-- One compact 2-column target step row (never surprise audio start) -->
      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="athar-btn-secondary min-h-11 w-full !px-3 text-sm"
          :disabled="targetIndex <= 0"
          @click="goTarget(-1)"
        >
          {{ t('quran.prevAyah') }}
        </button>
        <button
          type="button"
          class="athar-btn-secondary min-h-11 w-full !px-3 text-sm"
          :disabled="!targetCleared || targetIndex >= ayahs.length - 1"
          :title="!targetCleared ? t('quran.practice.locked') : undefined"
          @click="goTarget(1)"
        >
          {{ t('quran.nextAyah') }}
        </button>
      </div>
      <p v-if="!targetCleared && targetIndex < ayahs.length - 1" class="text-xs text-body">{{ t('quran.practice.locked') }}</p>
    </article>

    <!-- Context only when asked: +/-2 surrounding ayat, read-only -->
    <div v-if="targetAyah" class="space-y-3">
      <button
        type="button"
        class="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-full px-3 text-sm font-medium text-body hover:bg-panel hover:text-heading"
        :aria-expanded="showContext ? 'true' : 'false'"
        @click="showContext = !showContext"
      >
        <i :class="['pi text-xs', showContext ? 'pi-chevron-up' : 'pi-chevron-down']" aria-hidden="true" />
        {{ showContext ? t('quran.hideContext') : t('quran.showContext') }}
      </button>
      <div v-if="showContext" class="rounded-card border border-divider bg-card px-4 py-3">
        <div v-for="a in contextAyahs" :key="a.verse" class="border-b border-divider py-3 last:border-b-0">
          <p class="text-xs tabular-nums text-body" dir="ltr">{{ selectedChapter }}:{{ a.verse }}</p>
          <p class="context-arabic mt-1 font-arabic text-heading" dir="rtl" lang="ar">{{ a.arabic }}</p>
        </div>
      </div>
    </div>

    <!-- Quiet tafsir help, lazy-loaded only for the active target -->
    <div v-if="targetAyah">
      <button
        type="button"
        class="inline-flex min-h-11 min-w-11 items-center gap-2 px-2 text-sm font-medium text-body hover:text-heading"
        :aria-expanded="tafsirOpen ? 'true' : 'false'"
        @click="toggleTafsir"
      >
        {{ t('quran.tafsir.label') }}
      </button>
      <div v-if="tafsirOpen" class="rounded-card border-s-2 border-highlight bg-panel p-4">
        <p class="mb-2 text-xs font-medium text-body">{{ t('quran.tafsir.label') }} · {{ tafsirName }}</p>
        <AtharLoader v-if="isTafsirLoading(targetNumber)" class="!py-3" :label="t('quran.tafsir.loading')" />
        <p v-else-if="tafsirFor(targetNumber)" class="tafsir-arabic font-arabic text-heading" dir="rtl" lang="ar">
          {{ tafsirFor(targetNumber) }}
        </p>
        <p v-else class="text-sm text-body">{{ t('quran.tafsir.error') }}</p>
      </div>
    </div>

    <!-- Manual mark-as-memorised offer: keyed per target so exactly one offer exists -->
    <div v-if="targetCleared && auth.isLoggedIn" class="rounded-card bg-panel px-4 py-3">
      <MemoriseOffer
        :key="`${selectedChapter}:${targetNumber}`"
        :surah="Number(selectedChapter)"
        :ayah="targetNumber"
      />
    </div>

    <!-- Quiet footer options: auto-mic opt-in and practice translation meaning -->
    <footer class="flex flex-wrap items-center justify-between gap-3 border-t border-divider pt-4">
      <button
        type="button"
        class="athar-chip min-h-11 min-w-11 max-w-full text-start text-sm font-medium"
        :class="{ 'athar-chip--on': practiceAutoMic }"
        :aria-pressed="practiceAutoMic ? 'true' : 'false'"
        @click="toggleAutoMic"
      >
        {{ t('quran.autoMicLabel') }}
      </button>
      <label class="flex flex-wrap items-center gap-2.5 text-xs font-medium text-body">
        {{ t('quran.translation') }}
        <select
          class="athar-control !min-h-11 max-w-full text-sm"
          :value="showTranslation ? translationLang : 'none'"
          @change="onTranslationChange"
        >
          <option value="none">{{ t('quran.arabicOnly') }}</option>
          <option value="en" lang="en">English</option>
          <option value="sw" lang="sw">Kiswahili</option>
        </select>
      </label>
    </footer>
  </section>
</template>

<script setup>
import { computed, inject, nextTick, ref, watch } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import { useAuthStore } from '@/stores/auth'
import MemoriseOffer from './MemoriseOffer.vue'

const bag = inject('quranReader')
const {
  t,
  modes,
  translationLang,
  showTranslation,
  selectedChapter,
  ayahs,
  route,
  playingVerse,
  playVerse,
  practicePhase,
  practiceError,
  practiceStatusText,
  practiceLevel,
  practiceCleared,
  wordClass,
  togglePracticeRecord,
  replayCurrentForPractice,
  practiceAutoMic,
  resetPracticeState,
  tafsirText,
  tafsirIsLoading,
  tafsirName,
  loadTafsir,
} = bag

const auth = useAuthStore()

const linkedStartVerse = computed(() => {
  const n = Number(route?.query?.ayah)
  return Number.isInteger(n) && n > 0 ? n : null
})

const selectedTargetVerse = ref(linkedStartVerse.value || 1)

const targetCardRef = ref(null)
let didInitialFocusScroll = false

// Frame the target card once when ayat arrive so Mic actions clear the floating dock.
watch(() => ayahs.value.length, (n) => {
  if (!n || didInitialFocusScroll) return
  didInitialFocusScroll = true
  nextTick(() => {
    const el = targetCardRef.value
    if (!el || typeof el.scrollIntoView !== 'function') return
    const reduce = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
    el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
  })
}, { immediate: true })
const showContext = ref(false)
const tafsirOpen = ref(false)

function syncTargetFromList() {
  const list = ayahs.value || []
  if (!list.length) return
  const verses = new Set(list.map(a => a.verse))
  const linked = linkedStartVerse.value
  if (linked != null && verses.has(linked)) {
    selectedTargetVerse.value = linked
    return
  }
  if (!verses.has(selectedTargetVerse.value)) {
    selectedTargetVerse.value = list[0].verse
  }
}

watch(() => ayahs.value.length, syncTargetFromList, { immediate: true })
watch(() => ayahs.value[0]?.verse, syncTargetFromList)

watch(selectedChapter, (chapter, prev) => {
  if (prev === undefined || chapter === prev) return
  const list = ayahs.value || []
  const targetInNewChapter = playingVerse.value != null && list.some(a => a.verse === playingVerse.value)
  selectedTargetVerse.value = targetInNewChapter ? playingVerse.value : (list[0]?.verse || 1)
  tafsirOpen.value = false
})

// Deep-link ?ayah=N jumps straight to that target when present in the loaded surah.
watch(linkedStartVerse, (n) => {
  if (n != null && ayahs.value.some(a => a.verse === n)) selectedTargetVerse.value = n
})

// Once playing/reciting is active for a verse, follow the session (incl. auto-advance after clear).
watch(playingVerse, (v) => {
  if (v == null || practicePhase.value === 'idle') return
  if (ayahs.value.some(a => a.verse === v)) selectedTargetVerse.value = v
})

const targetAyah = computed(() => (
  ayahs.value.find(a => a.verse === selectedTargetVerse.value) || ayahs.value[0] || null
))
const targetNumber = computed(() => targetAyah.value?.verse || 1)
const targetIndex = computed(() => ayahs.value.findIndex(a => a.verse === targetNumber.value))
const targetCleared = computed(() => practiceCleared[`${selectedChapter.value}:${targetNumber.value}`] === true)

const clearedCount = computed(() => {
  const chapter = selectedChapter.value
  const verseSet = new Set(ayahs.value.map(a => a.verse))
  return Object.keys(practiceCleared).filter((key) => {
    const [ch, v] = key.split(':').map(Number)
    return chapter && v > 0 && ch === chapter && verseSet.has(v) && practiceCleared[key] === true
  }).length
})

const practiceProgressPercent = computed(() => (
  ayahs.value.length ? (clearedCount.value / ayahs.value.length) * 100 : 0
))

const levelPercent = computed(() => Math.round(Math.min(1, Math.max(0, practiceLevel.value || 0)) * 100))
const phaseAllowsRecord = computed(() => ['awaiting_repeat', 'clear'].includes(practicePhase.value))
const phaseIsBusy = computed(() => ['listening', 'checking', 'correcting'].includes(practicePhase.value))

const contextAyahs = computed(() => ayahs.value.filter(
  a => a.verse !== targetNumber.value && Math.abs(a.verse - targetNumber.value) <= 2,
))

function alignTarget() {
  selectedTargetVerse.value = targetNumber.value
}

function playTargetModel() {
  alignTarget()
  playVerse(targetNumber.value, { queue: false })
}

function replayTarget() {
  alignTarget()
  if (playingVerse.value === targetNumber.value) {
    replayCurrentForPractice()
  } else {
    playVerse(targetNumber.value, { queue: false })
  }
}

function recordTarget() {
  // A model listen always comes before recording a not-yet-current target.
  if (playingVerse.value !== targetNumber.value) {
    playTargetModel()
    return
  }
  togglePracticeRecord()
}

function goTarget(delta) {
  const list = ayahs.value
  if (!list.length) return
  const nextIndex = Math.min(list.length - 1, Math.max(0, targetIndex.value + delta))
  if (nextIndex === targetIndex.value) return
  // Stop any live take/timers cleanly without clearing previously cleared ayat.
  resetPracticeState?.()
  selectedTargetVerse.value = list[nextIndex].verse
}

function isTafsirLoading(verse) {
  if (typeof tafsirIsLoading === 'function') return Boolean(tafsirIsLoading(verse))
  return Boolean(tafsirIsLoading?.value)
}

function tafsirFor(verse) {
  if (typeof tafsirText === 'function') return tafsirText(verse) || ''
  return tafsirText?.value?.[verse] || ''
}

function toggleTafsir() {
  tafsirOpen.value = !tafsirOpen.value
  if (tafsirOpen.value) loadTafsir?.(targetNumber.value)
}

watch(targetNumber, (n, old) => {
  if (tafsirOpen.value && n !== old) loadTafsir?.(n)
})

function toggleAutoMic() {
  const next = !practiceAutoMic.value
  if (typeof bag.setPracticeAutoMic === 'function') bag.setPracticeAutoMic(next)
  else practiceAutoMic.value = next
}

function onTranslationChange(event) {
  const lang = event.target.value
  if (typeof bag.setTranslationLang === 'function') bag.setTranslationLang(lang)
  else {
    translationLang.value = lang
    if (modes) modes.translation = lang !== 'none'
  }
}
</script>

<style scoped>
.practice-arabic {
  font-size: clamp(28px, 6.8vw, 36px);
  line-height: 2.2;
  text-align: right;
}
.practice-arabic .quran-word {
  font-size: inherit;
  line-height: inherit;
  padding-inline: 0;
}
.target-card { scroll-margin-top: 7rem; }
.context-arabic {
  font-size: 1.375rem;
  line-height: 2.05;
  text-align: right;
}
.tafsir-arabic {
  font-size: 1.5rem;
  line-height: 2.15;
}
</style>
