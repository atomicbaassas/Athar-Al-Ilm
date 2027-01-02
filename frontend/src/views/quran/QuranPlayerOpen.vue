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
        <button type="button" class="athar-icon-btn lg:order-last" :aria-label="t('quran.player.close')" :title="t('quran.player.close')" @click="closePlayer">
          <i class="pi pi-times" aria-hidden="true" />
        </button>
        <div class="min-w-0 flex-1 text-center leading-tight lg:text-start">
          <h2 :id="titleId" class="truncate text-lg font-semibold text-heading lg:text-2xl">{{ surahName }}</h2>
          <p class="text-xs lg:text-base">{{ t('quran.player.ayahOf', { n: index + 1, total }) }}</p>
        </div>
        <button type="button" class="athar-icon-btn max-lg:hidden" :aria-label="t('quran.share')" :title="t('quran.share')" @click="share">
          <i class="pi pi-share-alt" aria-hidden="true" />
        </button>
        <button type="button" class="athar-icon-btn" :aria-label="t('quran.player.settings')" :title="t('quran.player.settings')" @click="emit('settings')">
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
                  class="player-btned-control"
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

      <!-- The same bar as under the reader. -->
      <div class="controls shrink-0 border-t border-divider bg-card">
        <PlayerBar full>
          <template #meta>
            <p v-if="audioError" class="text-danger" role="alert">{{ audioError }}</p>
            <ReciterPicker />
          </template>
          <PlayerSize state="open" />
        </PlayerBar>
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, unref, useId, watch } from 'vue'
import ArchNumber from '@/components/common/ArchNumber.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { useModalA11y } from '@/composables/useModalA11y'
import PlayerBar from './PlayerBar.vue'
import PlayerSize from './PlayerSize.vue'
import ReciterPicker from './ReciterPicker.vue'
import { closePlayer, usePlayer } from './playerState'

const emit = defineEmits(['settings'])

const {
  bag, t, ayahs, total, playingVerse, index, ayah, surahName, share,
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

.controls { padding-bottom: env(safe-area-inset-bottom); }
/* A short screen has less room around the ayah, which scrolls. */
@media (max-height: 720px) {
  .arch { min-height: 0; padding-top: 44px; padding-bottom: 12px; }
  .neighbour { min-height: 48px; }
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
}
@media (min-width: 1024px) and (max-height: 720px) {
  .arch { padding-top: 64px; padding-bottom: 16px; }
  .neighbour { min-height: 72px; }
}
/* A phone on its side: the ayah alone. */
@media (max-height: 500px) {
  .neighbour { display: none; }
  .arch { padding-top: 12px; border-radius: 48px 48px 16px 16px; }
}
</style>
