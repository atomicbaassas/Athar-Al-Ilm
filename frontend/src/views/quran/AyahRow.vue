<!--
  One ayah: its number (which opens the ayah's menu), the Arabic, and what shows with it.
  The list around the rows calls useVisibleTafsir.
-->
<template>
  <li
    :id="`ayah-${ayah.verse}`"
    ref="rowRef"
    :data-verse="ayah.verse"
    class="ayah-row scroll-mt-28"
    :class="[
      current ? 'ayah-row--current rounded-card bg-now' : 'border-b border-divider last:border-b-0',
      showTranslation ? 'ayah-row--translated' : 'ayah-row--arabic',
      { 'ayah-row--narrow': optionsOpen },
    ]"
    :style="{ '--step': step }"
    :aria-current="current ? 'true' : undefined"
  >
    <!-- Left to right in every interface language, so the Arabic stays at the right. -->
    <div data-line dir="ltr" class="flex items-start gap-3 lg:items-center lg:gap-7" :class="{ 'flex-row-reverse': !showTranslation }">
      <!-- A 44px target around the smaller arch, without moving the arch. -->
      <div class="relative -mx-1.5 -mb-1.5 shrink-0 lg:mx-[-5px] lg:mb-0">
        <button
          ref="menuBtnRef"
          type="button"
          class="flex h-11 w-11 items-start justify-center rounded-control lg:items-center"
          :aria-label="t('quran.verseActions', { n: ayah.verse })"
          :title="t('quran.verseActions', { n: ayah.verse })"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          :aria-controls="menuOpen ? menuId : undefined"
          aria-haspopup="menu"
          @click="menuOpen ? closeMenu() : openMenu()"
        >
          <ArchNumber :n="ayah.verse" :current="current" class="lg:h-10 lg:w-[34px]" />
        </button>

        <!-- Floats over the rows, so opening it moves nothing. -->
        <div
          v-if="menuOpen"
          :id="menuId"
          role="menu"
          :dir="locale === 'ar' ? 'rtl' : 'ltr'"
          class="absolute top-full z-50 mt-1 w-60 rounded-card border border-divider bg-card p-1.5 shadow-lg"
          :class="showTranslation ? 'left-0' : 'right-0'"
        >
          <button
            v-for="action in actions"
            :key="action.icon"
            type="button"
            role="menuitem"
            class="flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-start text-sm font-medium text-heading hover:bg-panel"
            @click="choose(action.run)"
          >
            <i :class="['pi text-sm', action.icon]" aria-hidden="true" />
            {{ action.label }}
          </button>
        </div>
      </div>

      <!-- From `lg` the translation sits at the left of the Arabic, or under it where there is no room. -->
      <div class="min-w-0 flex-1 lg:flex lg:flex-row-reverse lg:flex-wrap lg:items-center lg:gap-x-7 lg:gap-y-1">
        <p class="ayah-arabic min-w-0 break-words font-arabic text-heading lg:flex-[1.25_1_300px]" dir="rtl" lang="ar">
          <template v-if="highlightWords">
            <span
              v-for="(word, index) in ayah.words"
              :key="index"
              class="quran-word rounded-control px-0.5"
              :class="wordClass(ayah.verse, index + 1)"
            >{{ word }}{{ index < ayah.words.length - 1 ? ' ' : '' }}</span>
          </template>
          <template v-else>{{ ayah.arabic }}</template>
        </p>
        <p
          v-if="showTranslation && ayah.translation"
          class="ayah-translation mt-3 min-w-0 break-words text-body lg:mt-0 lg:flex-[1_1_240px]"
          dir="ltr"
          :lang="translationLang"
        >{{ ayah.translation }}</p>
      </div>
    </div>

    <div v-if="tafsirOpen" data-tafsir class="mt-3 rounded-control border-s-2 border-highlight bg-panel p-4 sm:p-5">
      <p class="mb-2 text-xs font-semibold text-body">{{ t('quran.tafsir.label') }} · {{ tafsirName }}</p>
      <AtharLoader v-if="tafsirIsLoading(ayah.verse)" class="min-h-24 !py-4" :label="t('quran.tafsir.loading')" />
      <p v-else-if="tafsirText(ayah.verse)" class="tafsir-arabic font-arabic text-heading" dir="rtl" lang="ar">
        {{ tafsirText(ayah.verse) }}
      </p>
      <p v-else-if="tafsirAnswered" class="text-sm text-body">{{ t('quran.tafsir.error') }}</p>
      <!-- Not asked for yet: the row is still far from the screen. -->
      <div v-else class="min-h-24" />
    </div>
  </li>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import ArchNumber from '@/components/common/ArchNumber.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { saveModes, tafsirCacheKey } from '@/api/quran'

const props = defineProps({
  ayah: { type: Object, required: true },
  current: { type: Boolean, default: false },
})

const {
  locale,
  modes,
  experience,
  translationLang,
  showTranslation,
  optionsOpen,
  selectedChapter,
  playingVerse,
  quranArSize,
  tafsirName,
  tafsirMap,
  tafsirText,
  tafsirIsLoading,
  loadTafsir,
  wordClass,
  playVerse,
  copyShare,
} = inject('quranReader')
const { t } = useI18n({ useScope: 'global' })

// The smaller and larger reader sizes are 4px down and 6px up from the middle one.
const step = computed(() => ['-0.25rem', '0rem', '0.375rem'][quranArSize.value] || '0rem')

const highlightWords = computed(() => (
  modes.wordSync && modes.player && playingVerse.value === props.ayah.verse && props.ayah.words?.length > 0
))

// Follows the "Tafsir" setting until this one ayah is opened or closed from its menu.
const tafsirChoice = ref(null)
const tafsirOpen = computed(() => tafsirChoice.value ?? Boolean(modes.tafsir))
const tafsirAnswered = computed(() => (
  tafsirMap.value[tafsirCacheKey(selectedChapter.value, props.ayah.verse)] !== undefined
))
watch([() => modes.tafsir, selectedChapter], () => { tafsirChoice.value = null })

function play(queue) {
  if (!modes.player) {
    modes.player = true
    saveModes(modes)
  }
  playVerse(props.ayah.verse, { queue })
}

function toggleTafsir() {
  tafsirChoice.value = !tafsirOpen.value
  if (tafsirChoice.value) loadTafsir(props.ayah.verse)
}

const actions = computed(() => [
  {
    icon: 'pi-play',
    label: t('quran.playFromAyah', { n: props.ayah.verse }),
    run: () => play(experience.value !== 'practice'),
  },
  { icon: 'pi-volume-up', label: t('quran.playOnlyAyah'), run: () => play(false) },
  { icon: 'pi-book', label: t(tafsirOpen.value ? 'quran.tafsir.hide' : 'quran.tafsir.show'), run: toggleTafsir },
  { icon: 'pi-share-alt', label: t('quran.share'), run: () => copyShare(props.ayah.verse) },
])

const rowRef = ref(null)
const menuBtnRef = ref(null)
const menuOpen = ref(false)
const menuId = useId()

// A press on another row's number is outside this row, so only one menu stays open.
function openMenu() {
  menuOpen.value = true
  document.addEventListener('pointerdown', onOutsidePointer, true)
  document.addEventListener('keydown', onMenuKeydown, true)
  nextTick(() => rowRef.value?.querySelector('[role="menuitem"]')?.focus())
}
function removeMenuListeners() {
  document.removeEventListener('pointerdown', onOutsidePointer, true)
  document.removeEventListener('keydown', onMenuKeydown, true)
}
function closeMenu({ restoreFocus = false } = {}) {
  menuOpen.value = false
  removeMenuListeners()
  if (restoreFocus) nextTick(() => menuBtnRef.value?.focus())
}
function choose(run) {
  closeMenu({ restoreFocus: true })
  run()
}
function onOutsidePointer(event) {
  if (!rowRef.value?.contains(event.target)) closeMenu()
}
function onMenuKeydown(event) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopImmediatePropagation()
    closeMenu({ restoreFocus: true })
    return
  }
  if (event.key === 'Tab') return closeMenu()
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const items = [...rowRef.value.querySelectorAll('[role="menuitem"]')]
  const at = items.indexOf(document.activeElement)
  const delta = event.key === 'ArrowDown' ? 1 : -1
  const next = at === -1 ? (delta > 0 ? 0 : items.length - 1) : (at + delta + items.length) % items.length
  event.preventDefault()
  items[next].focus()
}

onBeforeUnmount(removeMenuListeners)
</script>

<style scoped>
/* Reading sizes from the design, for the middle text size. `--step` is the reader's choice. */
.ayah-row { padding-block: 12px; }
.ayah-row--arabic { padding-block: 7px; }
.ayah-row--current { margin-inline: -14px; padding-inline: 14px; }

.ayah-arabic { font-size: calc(var(--size) + var(--step)); text-align: right; }
.ayah-row--translated .ayah-arabic { --size: 1.75rem; line-height: 1.95; } /* 28px */
.ayah-row--arabic .ayah-arabic { --size: 1.9375rem; line-height: 1.8; padding-bottom: 9px; } /* 31px */
.ayah-translation { font-size: 1rem; line-height: 1.45; }

@media (min-width: 1024px) {
  .ayah-row { padding: 9px 20px; }
  .ayah-row--current { margin-inline: 0; padding: 12px 20px; }
  .ayah-row--translated .ayah-arabic { --size: 2rem; line-height: 1.85; padding-bottom: 10px; } /* 32px */
  .ayah-row--arabic .ayah-arabic { --size: 2.5rem; line-height: 1.7; padding-bottom: 13px; } /* 40px */
  .ayah-row--arabic.ayah-row--narrow .ayah-arabic { --size: 2.25rem; } /* 36px, settings open */
  .ayah-translation { font-size: 1.0625rem; line-height: 1.5; }
}

/* Amiri draws small: Tafsir needs about 24px to read comfortably. */
.tafsir-arabic { font-size: 1.45rem; line-height: 2.1; }

.quran-word { transition: color 0.12s ease, background-color 0.12s ease; }
@media (prefers-reduced-motion: reduce) {
  .quran-word { transition: none; }
}
</style>
