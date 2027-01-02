<template>
  <li
    :id="`ayah-${ayah.verse}`"
    ref="rowRef"
    class="ayah-row relative scroll-mt-28 border-b border-divider py-4 last:border-b-0 sm:py-6"
    :class="{ 'ayah-row--current': currentAyah }"
  >
    <!-- One quiet reference + action strip above the line (no stacked boxes of controls). -->
    <div class="mb-3 flex items-center justify-between gap-2">
      <span class="text-sm font-medium tabular-nums text-body" dir="ltr">{{ selectedChapter }}:{{ ayah.verse }}</span>

      <div class="flex shrink-0 items-center gap-1">
        <button
          v-if="showTafsirButton"
          type="button"
          class="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium"
          :class="tafsirOpen ? 'bg-panel text-heading' : 'text-body hover:bg-panel hover:text-heading'"
          :aria-expanded="tafsirOpen ? 'true' : 'false'"
          @click="toggleTafsir"
        >
          {{ t('quran.tafsir.label') }}
          <i :class="['pi text-xs transition-transform', tafsirOpen ? 'pi-chevron-up' : 'pi-chevron-down']" aria-hidden="true" />
        </button>

        <button
          ref="menuBtnRef"
          type="button"
          class="ayah-icon-btn text-body hover:bg-panel hover:text-heading"
          :aria-label="t('quran.verseActions', { n: ayah.verse })"
          :title="t('quran.verseActions', { n: ayah.verse })"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          :aria-controls="menuId"
          aria-haspopup="menu"
          @click="toggleMenu"
        >
          <i class="pi pi-ellipsis-v text-base" aria-hidden="true" />
        </button>
      </div>
    </div>

    <!-- Action menu floats under the row header; opening it never shifts reading rows. -->
    <div
      v-if="menuOpen"
      :id="menuId"
      role="menu"
      class="quran-actions-menu absolute end-3 z-50 w-60 max-w-[80vw] rounded-card border border-divider bg-card p-1.5 shadow-lg"
      style="top: 3.75rem"
    >
      <button type="button" role="menuitem" class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm font-medium text-heading hover:bg-panel" @click="onPlayFromHere">
        <i class="pi pi-play text-sm" aria-hidden="true" />
        {{ t('quran.playFromAyah', { n: ayah.verse }) }}
      </button>
      <button type="button" role="menuitem" class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm font-medium text-heading hover:bg-panel" @click="onPlayOnlyThis">
        <i class="pi pi-volume-up text-sm" aria-hidden="true" />
        {{ t('quran.playOnlyAyah') }}
      </button>
      <button v-if="!showTafsirButton" type="button" role="menuitem" class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm font-medium text-heading hover:bg-panel" @click="onReadTafsir">
        <i class="pi pi-book text-sm" aria-hidden="true" />
        {{ t('quran.tafsir.show') }}
      </button>
      <button type="button" role="menuitem" class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm font-medium text-heading hover:bg-panel" @click="onShareVerse">
        <i class="pi pi-share-alt text-sm" aria-hidden="true" />
        {{ t('quran.share') }}
      </button>
    </div>

    <!-- Full width Arabic: no side button stealing reading measure on a phone. -->
    <p class="ayah-arabic break-words font-arabic text-heading" :class="sizeClass" dir="rtl" lang="ar">
      <template v-if="modes.wordSync && modes.player && playingVerse === ayah.verse && ayah.words?.length">
        <span
          v-for="(word, wi) in ayah.words"
          :key="`${ayah.verse}-${wi}`"
          class="quran-word inline rounded-control px-0.5"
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

    <div v-if="showTafsirButton && tafsirOpen" class="mt-4 rounded-control border-s-2 border-highlight bg-panel p-4 sm:p-5">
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
import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { saveModes } from '@/api/quran'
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
  playVerse,
  loadTafsir,
  practiceCleared,
} = inject('quranReader')
const auth = useAuthStore()

const props = defineProps({ ayah: { type: Object, required: true } })

const rowRef = ref(null)
const menuBtnRef = ref(null)
const menuOpen = ref(false)
const menuId = `ayah-actions-${props.ayah.verse}-${getCurrentInstance()?.uid || 0}`

const currentAyah = computed(() => playingVerse.value === props.ayah.verse)
// A−/A+ always drives Arabic reading size across every mode.
const sizeClass = computed(() => (
  ['ayah-arabic--s0', 'ayah-arabic--s1', 'ayah-arabic--s2'][quranArSize.value] || 'ayah-arabic--s1'
))

// Tafsir opens only when asked for (globally or on this one ayah).
const tafsirRequested = ref(false)
const tafsirOpen = ref(false)
const showTafsirButton = computed(() => Boolean(modes.tafsir || tafsirRequested.value))
watch(() => modes.tafsir, (on) => {
  if (!on) {
    tafsirOpen.value = false
    tafsirRequested.value = false
  }
})
function toggleTafsir() {
  tafsirOpen.value = !tafsirOpen.value
  if (tafsirOpen.value) loadTafsir(props.ayah.verse)
}

// Opening one menu and tapping another trigger fires outside pointerdown on the first
// card first — so only one ayah menu stays open without any global state.
function openMenu() {
  if (menuOpen.value) return
  menuOpen.value = true
  document.addEventListener('pointerdown', onOutsidePointer, true)
  document.addEventListener('keydown', onMenuKeydown, true)
  nextTick(() => {
    rowRef.value?.querySelector('[role="menuitem"]')?.focus()
  })
}
function closeMenu({ restoreFocus = false } = {}) {
  if (!menuOpen.value) return
  menuOpen.value = false
  document.removeEventListener('pointerdown', onOutsidePointer, true)
  document.removeEventListener('keydown', onMenuKeydown, true)
  if (restoreFocus) nextTick(() => menuBtnRef.value?.focus())
}
function toggleMenu() {
  if (menuOpen.value) closeMenu()
  else openMenu()
}
function onOutsidePointer(event) {
  if (rowRef.value && !rowRef.value.contains(event.target)) closeMenu()
}
function onMenuKeydown(event) {
  if (!menuOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeMenu({ restoreFocus: true })
    event.stopPropagation()
    event.stopImmediatePropagation?.()
    return
  }
  if (event.key === 'Tab') {
    closeMenu()
    return
  }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const items = [...(rowRef.value?.querySelectorAll('[role="menuitem"]') || [])].filter(el => !el.disabled)
    if (!items.length) return
    const idx = items.indexOf(document.activeElement)
    const delta = event.key === 'ArrowDown' ? 1 : -1
    const nextIdx = idx === -1 ? (delta > 0 ? 0 : items.length - 1) : (idx + delta + items.length) % items.length
    event.preventDefault()
    items[nextIdx].focus()
  }
}

function ensurePlayer() {
  if (!modes.player) {
    modes.player = true
    saveModes(modes)
  }
}
function onPlayFromHere() {
  closeMenu()
  ensurePlayer()
  playVerse?.(props.ayah.verse, { queue: experience.value !== 'practice' })
}
function onPlayOnlyThis() {
  closeMenu()
  ensurePlayer()
  playVerse?.(props.ayah.verse, { queue: false })
}
function onReadTafsir() {
  closeMenu()
  tafsirRequested.value = true
  tafsirOpen.value = true
  loadTafsir(props.ayah.verse)
}
function onShareVerse() {
  closeMenu()
  copyShare(props.ayah.verse)
}

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsidePointer, true)
  document.removeEventListener('keydown', onMenuKeydown, true)
})
</script>

<style scoped>
@reference '../../assets/main.css';
.ayah-row--current {
  margin-inline: -10px;
  padding-inline: 10px;
  @apply rounded-control;
  background: rgb(var(--highlight) / 0.1);
}
.ayah-icon-btn {
  height: 44px;
  width: 44px;
  min-height: 44px;
  min-width: 44px;
  @apply inline-flex shrink-0 items-center justify-center rounded-full transition-colors;
}
.ayah-arabic { display: block; line-height: 2.2; text-align: right; }
.ayah-arabic--s0 { font-size: clamp(24px, 6.4vw, 32px); line-height: 2.2; }
.ayah-arabic--s1 { font-size: clamp(28px, 7.6vw, 38px); line-height: 2.2; }
.ayah-arabic--s2 { font-size: clamp(34px, 9vw, 48px); line-height: 2.2; }

/* Tafsir in Amiri needs at least ~24px to read comfortably (Amiri draws small at body sizes). */
.tafsir-arabic { font-size: 1.45rem; line-height: 2.1; color: rgb(var(--heading)); }

.quran-word {
  font-size: inherit;
  line-height: inherit;
  transition: color 0.12s ease, background-color 0.12s ease;
}

@media (prefers-reduced-motion: reduce) {
  .quran-word { transition: none; }
}
</style>
