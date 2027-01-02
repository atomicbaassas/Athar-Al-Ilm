<!--
  The full-screen player: the ayah being recited in an arch, its neighbours outside it. A long ayah,
  or any ayah with Tafsir, gets a plain frame that scrolls. Escape or the close button goes back.
-->
<template>
  <Teleport to="body">
    <section
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      tabindex="-1"
      class="player-open fixed inset-0 z-50 flex flex-col bg-page text-body focus:outline-hidden"
    >
      <!-- The page behind is inert, so what it announces is said again here. -->
      <p class="sr-only" role="status">{{ announcement }}</p>

      <header class="flex min-h-16 shrink-0 items-center gap-2 px-2.5 lg:px-8 lg:py-[18px]">
        <button type="button" class="round h-11 w-11 lg:order-last" :aria-label="t('quran.player.close')" :title="t('quran.player.close')" @click="closePlayer">
          <i class="pi pi-chevron-down lg:hidden" aria-hidden="true" />
          <i class="pi pi-times max-lg:hidden" aria-hidden="true" />
        </button>
        <div class="min-w-0 flex-1 text-center leading-tight lg:text-start">
          <h2 :id="titleId" class="truncate text-lg font-semibold text-heading lg:text-2xl">{{ surahName }}</h2>
          <p class="text-xs lg:text-base">{{ t('quran.player.ayahOf', { n: index + 1, total }) }}</p>
        </div>
        <button type="button" class="round h-11 w-11 max-lg:hidden" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
          <i class="pi pi-share-alt" aria-hidden="true" />
        </button>
        <button type="button" class="round h-11 w-11" :aria-label="t('quran.player.settings')" :title="t('quran.player.settings')" @click="emit('settings')">
          <i class="pi pi-sliders-h" aria-hidden="true" />
        </button>
      </header>

      <div class="flex min-h-0 flex-1 flex-col">
        <AtharLoader v-if="loading" class="m-auto" :label="t('quran.loadingSurah', { name: surahName })" />
        <div v-else :class="long ? 'flex min-h-0 flex-1 flex-col px-5 py-2' : 'flex min-h-0 flex-1 flex-col overflow-y-auto'">
          <div :class="long ? 'contents' : 'm-auto flex w-full flex-col items-center justify-center gap-2.5 px-5 py-1 lg:flex-row lg:gap-6 lg:px-6'">
            <template v-for="side in sides" :key="side.step">
              <!-- The arch sits between the two; an empty side keeps it in the middle. -->
              <button
                v-if="side.ayah"
                type="button"
                data-neighbour
                class="neighbour flex w-full min-w-0 items-center justify-center gap-3.5 rounded-card lg:max-w-[330px] lg:flex-1 lg:flex-col lg:gap-2"
                :class="side.step < 0 ? 'order-1' : 'order-3'"
                :aria-label="t(side.label, { n: side.ayah.verse })"
                @click="step(side.step)"
              >
                <ArchNumber :n="side.ayah.verse" class="lg:hidden" />
                <span class="neighbour-ar min-w-0 truncate font-arabic text-quiet lg:w-full" dir="rtl" lang="ar">{{ side.ayah.arabic }}</span>
                <span class="text-sm max-lg:hidden">{{ t(side.label, { n: side.ayah.verse }) }}</span>
              </button>
              <div v-else-if="!long" class="hidden lg:block lg:max-w-[330px] lg:flex-1" :class="side.step < 0 ? 'order-1' : 'order-3'" />
            </template>

            <div
              :key="ayah.verse"
              :data-frame="long ? 'long' : 'arch'"
              class="order-2 flex w-full flex-col items-center border-2 border-highlight bg-card"
              :class="long ? 'min-h-0 flex-1 overflow-y-auto rounded-card p-5 lg:mx-auto lg:max-w-3xl lg:p-10' : 'arch justify-center'"
              :tabindex="long ? 0 : undefined"
              :role="long ? 'region' : undefined"
              :aria-label="long ? t('quran.player.ayahOf', { n: index + 1, total }) : undefined"
            >
              <ArchNumber :n="ayah.verse" current />
              <p
                data-arabic
                class="ayah-ar w-full break-words text-center font-arabic text-heading"
                :class="{ 'ayah-ar--only': arabicOnly, 'ayah-ar--long': long }"
                :style="{ '--ar-scale': scale }"
                dir="rtl"
                lang="ar"
              >
                <template v-if="showWords"><span
                  v-for="(word, wi) in ayah.words"
                  :key="`${ayah.verse}-${wi}`"
                  class="rounded-control"
                  :class="bag.wordClass(ayah.verse, wi + 1)"
                >{{ word }}{{ wi < ayah.words.length - 1 ? ' ' : '' }}</span></template>
                <template v-else>{{ ayah.arabic }}</template>
              </p>
              <p
                v-if="showTranslation && ayah.translation"
                class="mt-4 max-w-[460px] text-balance text-center text-base lg:text-xl"
                :lang="unref(bag.translationLang)"
                dir="ltr"
              >{{ ayah.translation }}</p>
              <p v-else-if="showTranslation && translationError" class="mt-4 text-center text-sm text-danger">{{ translationError }}</p>

              <div v-if="tafsirOn" class="mt-4 w-full border-t border-divider pt-4">
                <h3 class="mb-2 text-sm font-medium text-heading">{{ t('quran.tafsir.label') }}: {{ unref(bag.tafsirName) }}</h3>
                <p v-if="tafsir" class="whitespace-pre-wrap font-arabic text-2xl/[2] text-heading" dir="rtl" lang="ar">{{ tafsir }}</p>
                <AtharLoader v-else :label="t('quran.tafsir.loading')" inline />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="controls shrink-0 px-5 pt-3 lg:px-8 lg:pt-[22px]">
        <p v-if="audioError" class="mb-3 text-center text-sm text-danger" role="alert">{{ audioError }}</p>
        <RecitationProgress class="mx-auto max-w-[760px] [--bar:6px] lg:[--bar:7px]" />
        <div class="deck">
          <div class="reciter">
            <select
              class="reciter-select min-h-12 max-w-full rounded-full bg-transparent text-heading lg:border lg:border-field lg:bg-card lg:font-medium"
              :aria-label="t('quran.reciterLabel')"
              :value="unref(bag.reciterId)"
              @change="bag.reciterId.value = $event.target.value"
            >
              <option
                v-for="r in QURAN_RECITERS"
                :key="r.id"
                :value="r.id"
                :disabled="bag.modes.wordSync && !reciterHasTiming(r)"
              >{{ locale === 'ar' ? r.labelAr : r.label }}</option>
            </select>
          </div>
          <div class="transport flex items-center justify-center gap-[30px] lg:gap-4">
            <button type="button" class="round h-12 w-12" :aria-label="t('quran.prevAyah')" :disabled="atStart" @click="bag.stepAyah(-1)">
              <svg class="h-[26px] w-[26px] rtl:rotate-180 lg:h-6 lg:w-6" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.previous" /></svg>
            </button>
            <button type="button" class="play inline-flex shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight" :aria-label="t(isPlaying ? 'quran.pause' : 'quran.playSurah')" @click="bag.toggleStickyPlay()">
              <svg width="24" height="24" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="isPlaying ? ICONS.pause : ICONS.play" /></svg>
            </button>
            <button type="button" class="round h-12 w-12" :aria-label="t('quran.nextAyah')" :disabled="atEnd" @click="bag.stepAyah(1)">
              <svg class="h-[26px] w-[26px] rtl:rotate-180 lg:h-6 lg:w-6" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="ICONS.next" /></svg>
            </button>
          </div>
          <div class="pills flex gap-2.5">
            <button type="button" data-repeat class="pill" :class="repeatMode === 'off' ? 'border-field bg-card' : 'border-highlight bg-panel'" @click="cycleRepeat">
              <i class="pi pi-replay" aria-hidden="true" />
              {{ repeatLabel }}
            </button>
            <button type="button" class="pill border-field bg-card" :aria-label="`${t('quran.speedLabel')} ${speed}×`" @click="bag.cycleSpeed()">
              <span>{{ t('quran.speed') }} <bdi dir="ltr">{{ speed }}×</bdi></span>
            </button>
          </div>
        </div>
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, unref, useId, watch } from 'vue'
import { QURAN_RECITERS, reciterHasTiming } from '@/api/quran'
import ArchNumber from '@/components/common/ArchNumber.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { useModalA11y } from '@/composables/useModalA11y'
import RecitationProgress from './RecitationProgress.vue'
import { closePlayer, ICONS, usePlayer } from './playerState'

const emit = defineEmits(['settings'])

const {
  bag, t, locale, ayahs, total, playingVerse, index, ayah, isPlaying, surahName, speed,
  repeatMode, repeatLabel, cycleRepeat, atStart, atEnd, share,
} = usePlayer()

const titleId = useId()
const loading = computed(() => Boolean(unref(bag.ayahLoading)))
const tafsirOn = computed(() => Boolean(bag.modes.tafsir))
const showTranslation = computed(() => Boolean(unref(bag.showTranslation)))
const arabicOnly = computed(() => !showTranslation.value && !tafsirOn.value)
const translationError = computed(() => unref(bag.translationError))
const audioError = computed(() => unref(bag.audioError))
// Letters only: the marks above and below them take no room on the line.
const long = computed(() => tafsirOn.value || (ayah.value?.arabic.match(/[\u0621-\u063F\u0641-\u064A\u0671-\u06D3]/g)?.length || 0) > 220)
// The reader's text size, around the size drawn for the middle one.
const scale = computed(() => [0.85, 1, 1.18][unref(bag.quranArSize)] || 1)
const showWords = computed(() => Boolean(
  bag.modes.wordSync && bag.wordClass && playingVerse.value === ayah.value.verse && ayah.value.words?.length,
))
const sides = computed(() => [
  { step: -1, label: 'quran.player.previousAyah', ayah: long.value ? null : ayahs.value[index.value - 1] },
  { step: 1, label: 'quran.player.nextAyah', ayah: long.value ? null : ayahs.value[index.value + 1] },
])
const tafsir = computed(() => (tafsirOn.value && ayah.value ? bag.tafsirText(ayah.value.verse) : ''))
const announcement = computed(() => (unref(bag.shareCopied) ? t('quran.shareCopied') : unref(bag.liveStatus)))

watch([() => ayah.value?.verse, tafsirOn], ([verse, on]) => {
  if (on && verse) bag.loadTafsir(verse)
}, { immediate: true })

function step(delta) {
  // With nothing recited yet, stepping would start at the first ayah, not at the one tapped.
  if (playingVerse.value == null) bag.playVerse(ayahs.value[index.value + delta].verse, { queue: true })
  else bag.stepAyah(delta)
}

// Nothing behind may be tabbed to or read out. Announcement and badge pop-ups sit beside these
// three and stay usable. Undone before useModalA11y gives the focus back.
function setBehindInert(on) {
  for (const el of document.querySelectorAll('#athar-app > header, #athar-app > main, #athar-app > nav')) el.inert = on
}
onMounted(() => setBehindInert(true))
onBeforeUnmount(() => setBehindInert(false))
useModalA11y(ref(true), closePlayer)
</script>

<style scoped>
/* In a layer, so a utility such as `max-lg:hidden` still wins. */
@layer components {
  .round {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    justify-content: center;
    border-radius: 9999px;
    color: rgb(var(--heading));
  }
  .round:hover:not(:disabled) { background-color: rgb(var(--card)); }
  .round:disabled { opacity: 0.35; }
}

.neighbour { min-height: 72px; }
.neighbour-ar { font-size: 23px; line-height: 1.8; padding-bottom: 8px; }

.arch {
  max-width: 430px;
  min-height: 330px;
  padding: 96px 20px 28px;
  border-radius: 175px 175px 16px 16px;
}
.ayah-ar { margin-top: 10px; padding-bottom: 10px; font-size: calc(34px * var(--ar-scale)); line-height: 1.75; }
.ayah-ar--only { font-size: calc(38px * var(--ar-scale)); }
.ayah-ar--long { font-size: calc(28px * var(--ar-scale)); line-height: 1.95; }

/* Narrow on a tablet, like the arch. */
.controls { width: 100%; max-width: 520px; margin-inline: auto; padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
.deck { display: flex; flex-direction: column; margin-top: 14px; }
.transport { margin-bottom: 16px; }
.reciter { order: 1; display: flex; justify-content: center; margin-top: 6px; }
/* Above the slider's 44px target, which reaches toward this row. */
.transport, .pills { position: relative; z-index: 2; }
.play { width: 76px; height: 76px; }
.pill {
  display: inline-flex;
  flex: 1;
  min-height: 48px;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding-inline: 20px;
  border-width: 1px;
  border-radius: 9999px;
  color: rgb(var(--heading));
  font-size: 0.9375rem;
  font-weight: 500;
}
/* The closed box is as wide as the chosen name, where the browser can do that. */
.reciter-select { field-sizing: content; text-align: center; text-align-last: center; padding-inline-start: 1.25rem; }

/* A short screen keeps the play buttons in view: less room around the ayah, which scrolls. */
@media (max-height: 720px) {
  .arch { min-height: 0; padding-top: 44px; padding-bottom: 12px; }
  .neighbour { min-height: 48px; }
  .play { width: 60px; height: 60px; }
  .deck { margin-top: 10px; }
  .transport { margin-bottom: 8px; }
  .reciter { margin-top: 0; }
  .controls { padding-bottom: calc(6px + env(safe-area-inset-bottom)); }
}

@media (min-width: 1024px) {
  .neighbour { min-height: 120px; }
  .neighbour-ar { font-size: 28px; line-height: 1.9; }
  .arch {
    flex: 0 1 620px;
    max-width: none;
    min-height: min(500px, 56dvh);
    padding: 130px 40px 44px;
    border-radius: 310px 310px 18px 18px;
  }
  .ayah-ar { margin-top: 14px; padding-bottom: 16px; font-size: calc(56px * var(--ar-scale)); line-height: 1.7; }
  .ayah-ar--long { font-size: calc(28px * var(--ar-scale)); line-height: 1.95; }
  .controls { max-width: none; padding-bottom: 28px; }
  .deck { flex-direction: row; align-items: center; gap: 28px; margin-top: 16px; }
  .transport, .reciter, .pills { margin: 0; }
  .reciter { order: 0; flex: 1 1 0; justify-content: flex-end; }
  .pills { flex: 1 1 0; }
  .pill { flex: 0 0 auto; font-size: 1.0625rem; background-clip: padding-box; }
}
@media (min-width: 1024px) and (max-height: 720px) {
  .arch { padding-top: 64px; padding-bottom: 16px; }
  .neighbour { min-height: 72px; }
}
/* A phone on its side: the ayah alone, and the controls under the slider in one row. */
@media (max-height: 500px) {
  .neighbour { display: none; }
  .arch { padding-top: 12px; border-radius: 48px 48px 16px 16px; }
}
@media (max-height: 500px) and (min-width: 640px) {
  .deck { flex-direction: row; align-items: center; gap: 12px; margin-top: 8px; }
  .transport, .reciter, .pills { margin: 0; gap: 8px; }
  .reciter { order: 0; min-width: 0; flex: 1 1 0; }
  .controls { max-width: none; }
  .pill { padding-inline: 12px; white-space: nowrap; }
}
</style>
