<!-- Athar Recitation Studio: navy meta + scrub + transport + action deck. -->
<template>
  <div class="recitation-studio-mount">
    <!-- Mini bar surface: the only thing rendered for 'mini' -->
    <div v-if="surface === 'mini'" class="studio-mini fixed inset-x-3 z-40 mx-auto max-w-2xl rounded-card bg-card px-3 py-2.5 text-heading shadow-xl ring-1 ring-divider" role="region" :aria-label="t('quran.listen')">
      <div class="flex items-center gap-2" dir="auto">
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-highlight text-on-highlight"
          :aria-label="playerPrimaryLabel"
          @click="onPlayPause"
        >
          <svg class="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path v-if="isPlayingNow" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
            <path v-else d="M8 5v14l11-7L8 5z" />
          </svg>
        </button>
        <button
          type="button"
          class="flex min-h-11 min-w-11 flex-1 flex-col justify-center rounded-control px-1.5 text-start hover:bg-panel"
          :aria-label="t('quran.openStudio')"
          :title="t('quran.openStudio')"
          @click="openStudioFromMini"
        >
          <span class="block w-full truncate text-xs font-semibold text-heading">{{ miniTitle }}</span>
          <span class="block w-full truncate text-xs text-body">{{ miniSubtitle }}</span>
        </button>
        <button type="button" class="mini-button" :aria-label="t('quran.prevAyah')" :title="t('quran.prevAyah')" @click="onStep(-1)">
          <i class="pi pi-chevron-left rtl:rotate-180" aria-hidden="true" />
        </button>
        <button type="button" class="mini-button" :aria-label="t('quran.nextAyah')" :title="t('quran.nextAyah')" @click="onStep(1)">
          <i class="pi pi-chevron-right rtl:rotate-180" aria-hidden="true" />
        </button>
        <button type="button" class="studio-open-mini mini-button" :aria-label="t('quran.openStudio')" :title="t('quran.openStudio')" @click="openStudioFromMini">
          <i class="pi pi-chevron-up" aria-hidden="true" />
        </button>
      </div>
      <!-- Single slim progress hairline on mini (no verse scrub duplication). -->
      <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-track" aria-hidden="true">
        <div class="h-full rounded-full bg-highlight" :style="{ width: `${clampedProgress}%` }" />
      </div>
    </div>

    <!-- One canonical Studio body: rendered in place for inline, moved to body for fullscreen. -->
    <Teleport to="body" :disabled="surface !== 'fullscreen'">
      <section
        v-if="surface !== 'mini'"
        ref="rootEl"
        tabindex="-1"
        :role="surface === 'fullscreen' ? 'dialog' : 'region'"
        :aria-modal="surface === 'fullscreen' ? 'true' : undefined"
        :aria-label="surface === 'fullscreen' ? (t('quran.fullScreen') || t('quran.listen')) : t('quran.listen')"
        class="recitation-studio outline-none"
        :class="surface === 'fullscreen'
          ? 'studio-fullscreen recitation-studio--full fixed inset-0 z-50 flex flex-col overflow-hidden bg-page text-heading shadow-lg'
          : 'studio-inline recitation-studio--inline overflow-hidden rounded-card bg-panel text-body shadow-md ring-1 ring-divider'"
      >
        <!-- 1. Top header band -->
        <div :class="surface === 'fullscreen' ? 'mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col' : ''">
          <header class="px-4 pt-3 sm:px-5 sm:pt-4">
            <div class="flex items-center gap-1.5" dir="auto">
              <button
                type="button"
                class="header-icon-btn"
                :aria-label="t('quran.prevSurah')"
                :title="t('quran.prevSurah')"
                @click="onStepSurah(-1)"
              >
                <i class="pi pi-chevron-left text-xs rtl:rotate-180" aria-hidden="true" />
              </button>
              <select
                class="studio-surah-select min-w-0 flex-1 rounded-control border border-field bg-card px-3 text-heading"
                :value="selectedChapterValue"
                :dir="locale === 'ar' ? 'rtl' : 'ltr'"
                :aria-label="t('quran.surahs')"
                @change="onSurahChange"
              >
                <option v-for="s in surahOptions" :key="s.chapter" :value="s.chapter">{{ surahLabel(s) }}</option>
              </select>
              <button
                type="button"
                class="header-icon-btn"
                :aria-label="t('quran.nextSurah')"
                :title="t('quran.nextSurah')"
                @click="onStepSurah(1)"
              >
                <i class="pi pi-chevron-right text-xs rtl:rotate-180" aria-hidden="true" />
              </button>
            </div>

            <div class="mt-0.5 flex min-h-11 items-center justify-between gap-2">
              <p v-if="metaPage || metaJuz || verseCount" class="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 text-xs text-body">
                <template v-if="metaPage"><span>{{ t('quran.page') }} {{ metaPage }}</span><span aria-hidden="true">·</span></template>
                <template v-if="metaJuz"><span>{{ t('quran.juz') }} {{ metaJuz }}</span><span aria-hidden="true">·</span></template>
                <span class="whitespace-nowrap">{{ verseCount }} {{ t('quran.ayahs') }}</span>
              </p>
              <div class="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  class="header-icon-btn"
                  :aria-label="t('quran.share')"
                  :title="t('quran.share')"
                  @click="onShareCurrent"
                >
                  <i class="pi pi-share-alt text-sm" aria-hidden="true" />
                </button>
                <template v-if="surface === 'inline'">
                  <button
                    type="button"
                    class="studio-expand-btn header-icon-btn"
                    :aria-label="t('quran.openStudio')"
                    :title="t('quran.openStudio')"
                    @click="openFullscreen"
                  >
                    <i class="pi pi-window-maximize text-sm" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    class="header-icon-btn"
                    :aria-label="t('quran.minimizeStudio')"
                    :title="t('quran.minimizeStudio')"
                    @click="minimizeToBar"
                  >
                    <i class="pi pi-window-minimize text-sm" aria-hidden="true" />
                  </button>
                </template>
                <button
                  v-else
                  type="button"
                  class="studio-close-btn inline-flex min-h-11 w-auto items-center gap-1.5 rounded-control border border-field bg-card px-2.5 text-xs font-semibold text-heading hover:border-highlight"
                  :aria-label="t('quran.closeStudio')"
                  :title="t('quran.closeStudio')"
                  @click="minimizeToBar"
                >
                  <i class="pi pi-times text-xs" aria-hidden="true" />
                  <span class="whitespace-nowrap">{{ t('quran.closeStudio') }}</span>
                </button>
              </div>
            </div>
          </header>

          <!-- 2. Reading viewport: verses, translation and Tafsir live inside here -->
          <div :class="surface === 'fullscreen' ? 'flex min-h-0 flex-1 flex-col px-3 pt-3 sm:px-5' : 'px-3 pt-3 sm:px-5'">
            <div class="studio-pane overflow-hidden rounded-card border border-divider bg-card text-body" :class="surface === 'fullscreen' ? 'flex min-h-0 flex-1 flex-col' : ''">
              <!-- Ordered 2-row compact inner toolbar -->
              <div class="space-y-2 border-b border-divider bg-panel px-3 py-2.5">
                <label class="block text-xs font-semibold text-body" for="studio-arabic-with">
                  {{ t('quran.arabicWith') }}
                  <select id="studio-arabic-with" v-model="displaySource" class="studio-source-select mt-1 block w-full max-w-full rounded-control border border-field bg-card text-heading" :aria-label="t('quran.arabicWith')">
                    <option value="none">{{ t('quran.arabicOnly') }}</option>
                    <optgroup :label="t('quran.translation')">
                      <option value="en" lang="en">{{ enEditionLabel }}</option>
                      <option value="sw" lang="sw">{{ swEditionLabel }}</option>
                    </optgroup>
                    <optgroup :label="t('quran.tafsir.label')">
                      <option value="tafsir">{{ t('quran.tafsir.label') }} — {{ tafsirAttrib }}</option>
                    </optgroup>
                  </select>
                </label>

                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="inline-flex rounded-control bg-panel p-0.5 ring-1 ring-divider" role="group" :aria-label="t('quran.readView.label')">
                    <button
                      type="button"
                      class="scope-btn rounded-control px-3 text-xs font-semibold whitespace-nowrap"
                      :class="viewScope === 'single' ? 'bg-card text-heading shadow-sm' : 'text-body'"
                      :aria-pressed="viewScope === 'single' ? 'true' : 'false'"
                      @click="viewScope = 'single'"
                    >{{ t('quran.viewCurrentAyah') }}</button>
                    <button
                      type="button"
                      class="scope-btn rounded-control px-3 text-xs font-semibold whitespace-nowrap"
                      :class="viewScope === 'all' ? 'bg-card text-heading shadow-sm' : 'text-body'"
                      :aria-pressed="viewScope === 'all' ? 'true' : 'false'"
                      @click="viewScope = 'all'"
                    >{{ t('quran.viewAllAyat') }}</button>
                  </div>

                  <div class="flex items-center gap-0.5" dir="ltr" role="group" :aria-label="t('quran.arabicSize')">
                    <button
                      type="button"
                      class="size-btn"
                      :disabled="sizeIndex <= 0"
                      :aria-label="t('quran.smallerText')"
                      :title="t('quran.arabicSize')"
                      @click="onSizeStep(-1)"
                    >A−</button>
                    <button
                      type="button"
                      class="size-btn"
                      :disabled="sizeIndex >= 2"
                      :aria-label="t('quran.largerText')"
                      :title="t('quran.arabicSize')"
                      @click="onSizeStep(1)"
                    >A+</button>
                  </div>
                </div>
              </div>

              <p v-if="sourceFetchError" class="border-b border-divider bg-card px-3 py-1.5 text-xs font-semibold text-danger" role="status">{{ sourceFetchError }}</p>

              <ol
                ref="paneRef"
                class="studio-verse-scroll relative overflow-y-auto overscroll-contain px-3 py-2 sm:px-4"
                :aria-busy="bag.ayahLoading?.value ? 'true' : 'false'"
              >
                <li v-if="bag.ayahLoading?.value" class="flex min-h-40 items-center justify-center py-6">
                  <AtharLoader :label="t('quran.listen')" inline />
                </li>
                <li v-else-if="bag.ayahError?.value" class="p-4 text-sm text-danger" role="alert">{{ bag.ayahError.value || t('quran.loadError') }}</li>

                <template v-else>
                  <li
                    v-for="a in displayedVerses"
                    :key="a.verse"
                    :id="`ayah-${a.verse}`"
                    :data-player-verse="a.verse"
                    class="studio-verse-item player-verse py-3"
                    :class="a.verse === playingNow ? 'player-verse--on' : ''"
                  >
                    <div class="mx-auto flex max-w-3xl items-start gap-2">
                      <button
                        type="button"
                        class="player-verse-btn min-w-0 flex-1 rounded-control px-2 py-1 text-start"
                        :aria-label="`${t('quran.playAyah')} ${selectedChapterValue}:${a.verse}`"
                        :title="`${t('quran.playAyah')} ${selectedChapterValue}:${a.verse}`"
                        @click="playVerseRow(a.verse)"
                      >
                        <span class="mb-1 flex items-center gap-1.5 text-xs font-medium tabular-nums text-faint" dir="ltr">
                          <span>{{ selectedChapterValue }}:{{ a.verse }}</span>
                          <i v-if="a.verse === playingNow" class="pi text-xs text-highlight" :class="isPlayingNow ? 'pi-volume-up' : 'pi-play'" aria-hidden="true" />
                        </span>

                        <span
                          dir="rtl"
                          lang="ar"
                          class="verse-ar block break-words font-arabic text-heading"
                          :class="sizeClass"
                        ><template v-if="showWordsFor(a)"><span
                          v-for="(w, wi) in a.words"
                          :key="`${a.verse}-${wi}`"
                          class="quran-word inline"
                          :class="wordClassFor(a.verse, wi + 1)"
                        >{{ w }}{{ wi < a.words.length - 1 ? ' ' : '' }}</span></template><template v-else>{{ a.arabic }}</template></span>

                        <span
                          v-if="translationFor(a.verse, a.translation)"
                          class="verse-tr mt-2 block w-full break-words text-body"
                          :dir="displaySource === 'sw' ? 'ltr' : 'ltr'"
                          :lang="displaySource"
                        >{{ translationFor(a.verse, a.translation) }}</span>
                      </button>
                    </div>

                    <!-- Tafsir directly inside player WITHOUT outer click or extra mode switch -->
                    <div
                      v-if="displaySource === 'tafsir'"
                      class="tafsir-direct mx-auto mt-2 max-w-3xl rounded-control border-s-2 bg-panel p-3 text-heading"
                    >
                      <p v-if="tafsirContent(a.verse)" class="tafsir-text whitespace-pre-wrap font-arabic" dir="rtl" lang="ar">{{ tafsirContent(a.verse) }}</p>
                      <AtharLoader v-else :label="t('quran.tafsir.loading')" inline />
                    </div>
                  </li>
                </template>
              </ol>

              <p v-if="wordSyncUnavailable" class="border-t border-divider bg-card px-3 py-2 text-xs text-body" role="status">
                {{ t('quran.modes.wordSyncUnavailable') }}
              </p>
            </div>
          </div>

          <!-- 3. Playback Scrub + Transport + Reciter + Action/Toggle Deck -->
          <div class="px-3 pb-4 pt-3 sm:px-5">
            <div class="mx-auto max-w-4xl">
              <!-- One real interactive range control -->
              <input
                type="range"
                min="0"
                max="1000"
                step="1"
                class="studio-scrub block w-full accent-highlight"
                :value="Math.round(clampedProgress * 10)"
                :aria-label="t('quran.nowPlaying')"
                :title="t('quran.nowPlaying')"
                @input="onSeek(Number($event.target.value) / 10)"
              >
              <div class="flex items-center justify-between text-xs font-medium text-body tabular-nums">
                <span dir="ltr">{{ selectedChapterValue }}:{{ playingNow || displayedVerses[0]?.verse || 1 }}</span>
                <span>{{ Math.round(clampedProgress) }}%</span>
              </div>

              <!-- Classic transport row -->
              <div class="my-3 flex items-center justify-center gap-6 sm:gap-10" dir="ltr">
                <button
                  type="button"
                  class="transport-circle"
                  :disabled="prevDisabled"
                  :aria-label="t('quran.prevAyah')"
                  :title="t('quran.prevAyah')"
                  @click="onStep(-1)"
                >
                  <i class="pi pi-chevron-left text-sm" aria-hidden="true" />
                </button>

                <div class="flex flex-col items-center">
                  <button
                    type="button"
                    class="studio-play-btn inline-flex h-20 w-20 items-center justify-center rounded-full bg-highlight text-on-highlight shadow-lg"
                    :aria-label="playerPrimaryLabel"
                    :title="playerPrimaryLabel"
                    @click="onPlayPause"
                  >
                    <svg class="h-8 w-8" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path v-if="isPlayingNow" d="M6 5h4v14H6V5zm8 0h4v14h-4V5z" />
                      <path v-else d="M8 5v14l11-7L8 5z" />
                    </svg>
                  </button>
                  <span class="mt-1 text-xs font-medium text-body">{{ isPlayingNow ? t('quran.pause') : t('quran.playSurah') }}</span>
                </div>

                <button
                  type="button"
                  class="transport-circle"
                  :disabled="nextDisabled"
                  :aria-label="t('quran.nextAyah')"
                  :title="t('quran.nextAyah')"
                  @click="onStep(1)"
                >
                  <i class="pi pi-chevron-right text-sm" aria-hidden="true" />
                </button>
              </div>

              <!-- Reciter selector -->
              <div class="flex items-center gap-3">
                <label for="quran-reciter" class="shrink-0 text-xs font-semibold text-body">{{ t('quran.reciterLabel') }}</label>
                <select
                  id="quran-reciter"
                  class="studio-reciter-select min-w-0 flex-1 rounded-control border border-field bg-card text-heading"
                  :value="reciterValue"
                  @change="onReciterChange"
                >
                  <option
                    v-for="r in reciterOptions"
                    :key="r.id"
                    :value="r.id"
                    :disabled="modes.wordSync && !reciterHasTiming(r)"
                  >{{ locale === 'ar' ? r.labelAr : r.label }}</option>
                </select>
              </div>

              <!-- Action & toggle deck: 2x2 on phones, 4 on sm+ -->
              <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4" dir="auto">
                <!-- Word highlight toggle -->
                <button
                  type="button"
                  class="studio-word-toggle deck-btn min-h-11"
                  :class="modes.wordSync ? 'deck-btn--active' : ''"
                  :aria-pressed="modes.wordSync ? 'true' : 'false'"
                  :title="t('quran.modes.wordSyncHint')"
                  @click="toggleWordHighlight"
                >
                  <i class="pi pi-align-center text-xs" aria-hidden="true" />
                  <span class="truncate">{{ t('quran.modes.wordSync') }}</span>
                </button>

                <!-- Repeat menu -->
                <div :ref="el => setMenuRoot('repeat', el)" class="studio-menu-root relative min-w-0">
                  <button
                    type="button"
                    class="studio-repeat-trigger deck-menu-trigger deck-btn min-h-11 w-full"
                    :class="repeatMode !== 'off' ? 'deck-btn--active' : ''"
                    :aria-label="`${t('quran.repeatLabel')}: ${repeatMenuActiveLabel}`"
                    :aria-expanded="openMenu === 'repeat' ? 'true' : 'false'"
                    aria-haspopup="menu"
                    @click="toggleMenu('repeat')"
                  >
                    <i class="pi pi-replay shrink-0 text-xs" aria-hidden="true" />
                    <span class="truncate">{{ repeatTriggerText }}</span>
                  </button>

                  <div v-if="openMenu === 'repeat'" class="deck-menu absolute z-50" role="menu" :aria-label="t('quran.repeatLabel')" @keydown="onMenuKeydown">
                    <button
                      v-for="opt in repeatOptions"
                      :key="opt.value"
                      type="button"
                      role="menuitemradio"
                      :aria-checked="repeatMode === opt.value ? 'true' : 'false'"
                      class="deck-menu-item"
                      :class="repeatMode === opt.value ? 'text-body-active' : ''"
                      @click="onRepeatOption(opt.value)"
                    >
                      <i class="pi pi-check w-3 text-xs" :class="repeatMode === opt.value ? 'opacity-100' : 'opacity-0'" aria-hidden="true" />
                      <span class="text-start">{{ opt.label }}</span>
                    </button>

                    <div v-if="repeatMode === 'range' || rangeEditing" class="mt-1 space-y-2 border-t border-divider pt-2">
                      <div class="grid grid-cols-2 gap-2">
                        <label class="block text-xs font-medium text-body">
                          {{ t('quran.startAyahLabel') }}
                          <input v-model.number="rangeStart" type="number" min="1" :max="maxVerseNumber" class="deck-number-input mt-0.5 block w-full rounded-control border border-field bg-card text-heading" :aria-label="t('quran.startAyahLabel')">
                        </label>
                        <label class="block text-xs font-medium text-body">
                          {{ t('quran.endAyahLabel') }}
                          <input v-model.number="rangeEnd" type="number" min="1" :max="maxVerseNumber" class="deck-number-input mt-0.5 block w-full rounded-control border border-field bg-card text-heading" :aria-label="t('quran.endAyahLabel')">
                        </label>
                      </div>
                      <button type="button" class="deck-number-apply min-h-11 min-w-11 w-full rounded-control border border-highlight px-3 text-xs font-semibold text-highlight" @click="applyRangeDraft">
                        {{ t('quran.applyRange') }}
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Speed menu -->
                <div :ref="el => setMenuRoot('speed', el)" class="studio-menu-root relative min-w-0">
                  <button
                    type="button"
                    class="studio-speed-trigger deck-menu-trigger deck-btn min-h-11 w-full"
                    :class="speedValue !== 1 ? 'deck-btn--active' : ''"
                    :aria-label="`${t('quran.speedLabel')} ${speedValue}×`"
                    :aria-expanded="openMenu === 'speed' ? 'true' : 'false'"
                    aria-haspopup="menu"
                    @click="toggleMenu('speed')"
                  >
                    <span class="truncate text-sm font-semibold tabular-nums">{{ t('quran.speed') }} {{ speedValue }}×</span>
                  </button>
                  <div v-if="openMenu === 'speed'" class="deck-menu absolute z-50" role="menu" :aria-label="t('quran.speedLabel')" @keydown="onMenuKeydown">
                    <button
                      v-for="sp in QURAN_SPEEDS"
                      :key="sp"
                      type="button"
                      role="menuitemradio"
                      :aria-checked="speedValue === sp ? 'true' : 'false'"
                      class="deck-menu-item"
                      :class="speedValue === sp ? 'text-body-active' : ''"
                      @click="chooseSpeed(sp)"
                    >
                      <i class="pi pi-check w-3 text-xs" :class="speedValue === sp ? 'opacity-100' : 'opacity-0'" aria-hidden="true" />
                      <span class="tabular-nums">{{ sp }}×</span>
                    </button>
                  </div>
                </div>

                <!-- Sleep menu -->
                <div :ref="el => setMenuRoot('sleep', el)" class="studio-menu-root relative min-w-0">
                  <button
                    type="button"
                    class="studio-sleep-trigger deck-menu-trigger deck-btn min-h-11 w-full"
                    :class="sleepMinutesValue > 0 ? 'deck-btn--active' : ''"
                    :aria-label="sleepTriggerAria"
                    :aria-expanded="openMenu === 'sleep' ? 'true' : 'false'"
                    aria-haspopup="menu"
                    @click="toggleMenu('sleep')"
                  >
                    <i class="pi pi-clock shrink-0 text-xs" aria-hidden="true" />
                    <span class="truncate">{{ t('quran.sleep') }}{{ sleepMinutesValue > 0 ? ': ' + t('quran.sleepN', { n: sleepMinutesValue }) : '' }}</span>
                  </button>
                  <div v-if="openMenu === 'sleep'" class="deck-menu absolute z-50" role="menu" :aria-label="t('quran.sleep')" @keydown="onMenuKeydown">
                    <button
                      v-for="m in QURAN_SLEEP_MINUTES"
                      :key="m"
                      type="button"
                      role="menuitemradio"
                      :aria-checked="sleepMinutesValue === m ? 'true' : 'false'"
                      class="deck-menu-item"
                      :class="sleepMinutesValue === m ? 'text-body-active' : ''"
                      @click="chooseSleep(m)"
                    >
                      <i class="pi pi-check w-3 text-xs" :class="sleepMinutesValue === m ? 'opacity-100' : 'opacity-0'" aria-hidden="true" />
                      <span>{{ m === 0 ? t('quran.timerOff') : t('quran.sleepN', { n: m }) }}</span>
                    </button>
                  </div>
                </div>
              </div>

              <p v-if="bag.audioError?.value" class="mt-2 text-center text-xs font-medium text-danger" role="alert">{{ bag.audioError.value }}</p>
            </div>
          </div>
        </div>
      </section>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, inject, nextTick, onBeforeUnmount, onMounted, reactive, ref, unref, watch } from 'vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { useModalA11y } from '@/composables/useModalA11y'
import {
  QURAN_EDITIONS,
  QURAN_RECITERS,
  QURAN_SLEEP_MINUTES,
  QURAN_SPEEDS,
  quranApi,
  reciterHasTiming,
  saveModes,
} from '@/api/quran'
import { setStudioSurface, studioSurface } from './studioSurface'
import { quranLocationInfo } from '@/utils/quranLocationMeta'

const bag = inject('quranReader', null) || {}
const t = bag.t || ((key) => key)
const locale = computed(() => unref(bag.locale) || 'en')
const modes = bag.modes || { player: true, wordSync: false, tafsir: false }
const experience = computed(() => unref(bag.experience) || 'learn')
const selectedChapter = computed(() => Number(unref(bag.selectedChapter) || 1))
const selectedChapterValue = selectedChapter
const ayahs = computed(() => unref(bag.ayahs) || [])
const playingNow = computed(() => unref(bag.playingVerse))
const isPlayingNow = computed(() => Boolean(unref(bag.isPlaying)))
const progressValue = computed(() => Number(unref(bag.progressPct) || 0))
const clampedProgress = computed(() => Math.min(100, Math.max(0, progressValue.value)))
const speedValue = computed(() => Number(unref(bag.playbackSpeed) || 1))
const reciterValue = computed(() => unref(bag.reciterId) || QURAN_RECITERS[0].id)
const quranArSize = computed(() => unref(bag.quranArSize))
const sizeIndex = computed(() => Math.min(2, Math.max(0, Number(quranArSize.value ?? 1) || 0)))
const sizeClass = computed(() => ['pane-ar--0', 'pane-ar--1', 'pane-ar--2'][sizeIndex.value])
const verseCount = computed(() => ayahs.value.length || Number(bag.activeSurah && unref(bag.activeSurah)?.verses) || 0)
const maxVerseNumber = computed(() => Math.max(1, ayahs.value.at(-1)?.verse || ayahs.value.length || 286))

function expKey() {
  return experience.value === 'listen' ? 'listen' : 'learn'
}
function defaultSurfaceFor(tab) {
  return tab === 'learn' ? 'inline' : 'fullscreen'
}

const surface = computed(() => {
  const val = studioSurface[expKey()]
  return val === 'inline' || val === 'fullscreen' || val === 'mini' ? val : defaultSurfaceFor(expKey())
})

const lastLargeSurface = ref(experience.value === 'learn' ? 'inline' : 'fullscreen')
const openMenu = ref(null)
const rangeEditing = ref(false)
watch(surface, (val) => {
  closeMenu()
  if (val === 'inline' || val === 'fullscreen') lastLargeSurface.value = val
}, { immediate: true })

const rootEl = ref(null)
const modalVisible = computed(() => surface.value === 'fullscreen')
// The full-screen player covers the page, so nothing behind it may be tabbed to or read out.
// Announcement and badge pop-ups sit beside these two and stay usable.
function setBehindInert(on) {
  if (typeof document === 'undefined') return
  for (const el of document.querySelectorAll('#athar-app > header, #athar-app > main')) el.inert = on
}
// Before useModalA11y: the page must be usable again when focus goes back to it, and still be
// focused when the opener is remembered.
watch(modalVisible, async (on) => {
  if (on) await nextTick()
  setBehindInert(modalVisible.value)
}, { immediate: true })
onBeforeUnmount(() => setBehindInert(false))
useModalA11y(modalVisible, () => setStudioSurface(expKey(), 'mini'))

function openFullscreen() {
  lastLargeSurface.value = 'fullscreen'
  setStudioSurface(expKey(), 'fullscreen')
}
function minimizeToBar() {
  setStudioSurface(expKey(), 'mini')
}
function openStudioFromMini() {
  const target = lastLargeSurface.value || defaultSurfaceFor(expKey())
  setStudioSurface(expKey(), target)
}
watch(experience, (exp) => {
  closeMenu()
  if (surface.value === 'mini') lastLargeSurface.value = defaultSurfaceFor(exp === 'learn' ? 'learn' : 'listen')
})

// Surah chooser + page / juz metadata
const surahOptions = computed(() => {
  const list = unref(bag.surahs) || []
  if (Array.isArray(list) && list.length) return list
  return [{ chapter: selectedChapter.value, name: bag.activeSurah && unref(bag.activeSurah) ? (unref(bag.activeSurah).englishname || String(selectedChapter.value)) : String(selectedChapter.value) }]
})
function surahLabel(s) {
  if (locale.value === 'ar' && s?.arabicname) return `${s.arabicname} · ${s.chapter}`
  return `${s.chapter}. ${s.name || s.englishname}`
}
const metaInfo = computed(() => quranLocationInfo({
  chapter: selectedChapter.value,
  verse: 1,
  surahs: unref(bag.surahs) || [],
  pageRefs: unref(bag.pageRefs) || [],
  juzRefs: unref(bag.juzRefs) || [],
}) || {})
const metaPage = computed(() => metaInfo.value.page)
const metaJuz = computed(() => metaInfo.value.juz)
const surahTitleObj = computed(() => {
  if (bag.activeSurah) {
    const active = unref(bag.activeSurah)
    if (active && (active.name || active.englishname)) return active
  }
  return surahOptions.value.find(s => Number(s.chapter) === selectedChapter.value) || null
})
const surahTitle = computed(() => (locale.value === 'ar' && surahTitleObj.value?.arabicname) ? surahTitleObj.value.arabicname : (surahTitleObj.value?.name || surahTitleObj.value?.englishname || `${t('quran.surahs')} ${selectedChapter.value}`))

// Mini bar
const reciterOptions = computed(() => QURAN_RECITERS)
const activeReciterRow = computed(() => reciterOptions.value.find(r => r.id === reciterValue.value) || reciterOptions.value[0])
const RECITER_NAMES_AR = computed(() => activeReciterRow.value?.labelAr || activeReciterRow.value?.label || '')
const miniTitle = computed(() => `${surahTitle.value} · ${t('quran.nowPlaying')} ${playingNow.value || displayedVerses.value[0]?.verse || 1}`)
const miniSubtitle = computed(() => (locale.value === 'ar' ? RECITER_NAMES_AR.value : activeReciterRow.value?.label) || '')

// Playback transport
const playerPrimaryLabel = computed(() => (isPlayingNow.value ? t('quran.pause') : t('quran.playSurah')))
const prevDisabled = computed(() => Boolean(modes.player && playingNow.value !== null && playingNow.value != null && playingNow.value <= 1))
const nextDisabled = computed(() => Boolean(modes.player && playingNow.value !== null && playingNow.value != null && playingNow.value >= maxVerseNumber.value))

function ensureAudioMode() {
  if (!modes.player) {
    modes.player = true
    try { saveModes(modes) } catch { /* non-fatal */ }
  }
}
function onPlayPause() {
  ensureAudioMode()
  bag.toggleStickyPlay?.()
}
function onStep(delta) {
  ensureAudioMode()
  bag.stepAyah?.(delta)
}
function playVerseRow(verse) {
  ensureAudioMode()
  bag.playVerse?.(verse, { queue: true })
}
function onSeek(percent) {
  if (typeof bag.seekProgress === 'function') bag.seekProgress(percent)
}
function onSizeStep(d) {
  bag.stepQuranSize?.(d)
}
function onShareCurrent() {
  const v = playingNow.value || displayedVerses.value[0]?.verse || ayahs.value[0]?.verse || 1
  bag.copyShare?.(v)
  bag.syncShareQuery?.(v)
}
function onReciterChange(e) {
  const next = e?.target?.value
  if (!next) return
  if (bag.reciterId) bag.reciterId.value = next
}
function onSurahChange(e) {
  const n = Number(e?.target?.value)
  if (!Number.isInteger(n) || n < 1 || n > 114) return
  if (typeof bag.selectChapter === 'function') bag.selectChapter(n)
  else if (bag.selectedChapter) bag.selectedChapter.value = n
}
function onStepSurah(delta) {
  if (typeof bag.goSurah === 'function') {
    const next = selectedChapter.value + delta
    if (next >= 1 && next <= 114) bag.goSurah(delta)
    return
  }
  const next = Math.min(114, Math.max(1, selectedChapter.value + delta))
  onSurahChange({ target: { value: next } })
}
function toggleWordHighlight() {
  if (typeof bag.toggleMode === 'function') bag.toggleMode('wordSync')
  else { modes.wordSync = !modes.wordSync; try { saveModes(modes) } catch { /* ignore */ } }
}
const wordSyncUnavailable = computed(() => {
  if (!modes.wordSync) return false
  const timingError = bag.timingError ? Boolean(unref(bag.timingError)) : false
  const unavailableReciter = Boolean(playingNow.value != null) && !reciterHasTiming(reciterValue.value)
  return Boolean(timingError || unavailableReciter)
})

// View scope and Arabic-with display source (Tafsir OFF by default)
const viewScope = ref('all')
const enEditionLabel = QURAN_EDITIONS.en.label
const swEditionLabel = `Kiswahili — ${QURAN_EDITIONS.sw.label.split(' — ')[1]}`
const tafsirAttrib = "Al-Sa'di"
function defaultSourceForExp() {
  return 'none'
}
const displaySource = ref(defaultSourceForExp())
watch(experience, () => { displaySource.value = defaultSourceForExp(); rangeEditing.value = false })
// Explicit typing keeps runtime code simple.
const translationMaps = reactive({})
const sourceFetchError = ref('')
let transReqId = 0

const displayedVerses = computed(() => {
  const list = ayahs.value || []
  if (viewScope.value !== 'single') return list
  const target = playingNow.value || viewFocusVerse.value || list[0]?.verse
  return list.filter(a => Number(a.verse) === Number(target))
})
const viewFocusVerse = computed(() => ayahs.value[0]?.verse || 1)

watch([displaySource, selectedChapter], async ([src, ch]) => {
  sourceFetchError.value = ''
  if (src !== 'en' && src !== 'sw') return
  const key = `${src}:${Number(ch)}`
  if (translationMaps[key]) return
  // Reuse already-loaded global map when its language matches: exact same edition API.
  const globalLang = unref(bag.translationLang) || defaultSourceForExp()
  if (globalLang === src && ayahs.value.length && ayahs.value.every(a => a.translation)) {
    const map = {}
    for (const a of ayahs.value) map[Number(a.verse)] = a.translation
    translationMaps[key] = map
    return
  }
  const id = ++transReqId
  try {
    const payload = await quranApi.getChapter(QURAN_EDITIONS[src].id, Number(ch))
    if (id !== transReqId || displaySource.value !== src || selectedChapter.value !== Number(ch)) return
    const map = {}
    for (const r of payload?.chapter || []) map[Number(r.verse)] = r.text || ''
    translationMaps[key] = map
  } catch {
    if (id === transReqId && displaySource.value === src) {
      // Stay calm: fall back to warm verse text if it belongs to this language.
      sourceFetchError.value = ''
    }
  }
}, { immediate: true })

function translationFor(verse, warmText) {
  const src = displaySource.value
  if (src !== 'en' && src !== 'sw') return ''
  const key = `${src}:${selectedChapter.value}`
  const map = translationMaps[key]
  if (map) return map[Number(verse)] || ''
  const globalLang = unref(bag.translationLang) || defaultSourceForExp()
  return globalLang === src ? (warmText || '') : ''
}

// Active word highlight: plain text exact, only active verse wraps words.
function showWordsFor(a) {
  return Boolean(modes.wordSync && modes.player && playingNow.value === a.verse && Array.isArray(a.words) && a.words.length)
}
function wordClassFor(verse, wordNumber) {
  if (typeof bag.wordClass === 'function') {
    const cls = bag.wordClass(verse, wordNumber)
    if (cls) return cls
  }
  const active = bag.activeWordIndex ? Number(unref(bag.activeWordIndex)) : NaN
  if (!Number.isNaN(active) && playingNow.value === verse && (active === wordNumber - 1 || active === wordNumber)) return 'quran-word--active'
  return ''
}

// Visible-only lazy Tafsir loader (never eager across the whole surah)
const paneRef = ref(null)
const requestedTafsir = new Set()
const tafsirTick = ref(0)
let tafsirScrollTimer = null

function tafsirContent(verse) {
  tafsirTick.value // reactive dependency for synchronous test/store writes
  if (typeof bag.tafsirText !== 'function') return ''
  try { return bag.tafsirText(Number(verse)) || '' } catch { return '' }
}
function tafsirIsLoading(verse) {
  return typeof bag.tafsirIsLoading === 'function' ? Boolean(bag.tafsirIsLoading(Number(verse))) : false
}

function requestVisibleTafsir() {
  if (displaySource.value !== 'tafsir') return
  const list = displayedVerses.value || []
  if (!list.length) return
  const chapter = selectedChapter.value
  const pane = paneRef.value
  let versesToLoad = []
  const pr = pane?.getBoundingClientRect?.()
  if (pane && pr && pr.height > 0) {
    versesToLoad = [...pane.querySelectorAll('[data-player-verse]')]
      .filter((el) => {
        const r = el.getBoundingClientRect()
        return r.bottom >= pr.top - 180 && r.top <= pr.bottom + Math.max(pr.height * 0.6, 180)
      })
      .map(el => Number(el.dataset.playerVerse))
      .filter(v => Number.isFinite(v))
  } else {
    // jsdom or pre-layout fallback: bounded first window of ~5 verses (or single view).
    versesToLoad = list.slice(0, 5).map(a => Number(a.verse))
  }
  if (!versesToLoad.length) versesToLoad = list.slice(0, 5).map(a => Number(a.verse))

  let changed = false
  for (const v of versesToLoad) {
    const key = `${chapter}:${v}`
    if (requestedTafsir.has(key)) continue
    requestedTafsir.add(key)
    changed = true
    try { bag.loadTafsir?.(v) } catch { /* each fetch handles own error */ }
  }
  if (changed) {
    nextTick(() => { tafsirTick.value += 1 })
  }
}
function onPaneScroll() {
  if (displaySource.value !== 'tafsir') return
  if (tafsirScrollTimer) clearTimeout(tafsirScrollTimer)
  tafsirScrollTimer = setTimeout(() => {
    tafsirScrollTimer = null
    requestVisibleTafsir()
  }, 80)
}
let paneHoldUntil = 0
function holdAutoFollow() {
  paneHoldUntil = Date.now() + 8000
}
watch(paneRef, (el, prev) => {
  if (prev) {
    prev.removeEventListener('scroll', onPaneScroll)
    prev.removeEventListener('wheel', holdAutoFollow)
    prev.removeEventListener('touchstart', holdAutoFollow)
    prev.removeEventListener('pointerdown', holdAutoFollow)
  }
  if (el) {
    el.addEventListener('scroll', onPaneScroll, { passive: true })
    el.addEventListener('wheel', holdAutoFollow, { passive: true })
    el.addEventListener('touchstart', holdAutoFollow, { passive: true })
    el.addEventListener('pointerdown', holdAutoFollow, { passive: true })
  }
})
onBeforeUnmount(() => {
  const el = paneRef.value
  el?.removeEventListener('wheel', holdAutoFollow)
  el?.removeEventListener('touchstart', holdAutoFollow)
  el?.removeEventListener('pointerdown', holdAutoFollow)
})

// Follow reciting ayah inside the inner pane only — never scrolls the window.
watch(playingNow, (current) => {
  if (current == null || surface.value === 'mini' || Date.now() < paneHoldUntil) return
  nextTick(() => {
    const pane = paneRef.value
    if (!pane) return
    const row = pane.querySelector(`[data-player-verse="${Number(current)}"]`)
    if (!row) return
    const pr = pane.getBoundingClientRect()
    const rr = row.getBoundingClientRect()
    if (!pr.height) return
    const relTop = rr.top - pr.top
    if (relTop >= pr.height * 0.55 || relTop < 0) {
      const targetTop = Math.max(0, pane.scrollTop + relTop - pr.height * 0.18)
      if (typeof pane.scrollTo === 'function') pane.scrollTo({ top: targetTop, behavior: 'smooth' })
      else pane.scrollTop = targetTop
    }
  })
})
watch([displaySource, viewScope, () => displayedVerses.value, selectedChapter], () => {
  if (displaySource.value !== 'tafsir') return
  nextTick(() => {
    requestVisibleTafsir()
    // Re-scan after sync test store writes settle, once only for newly visible rows.
    nextTick(() => requestVisibleTafsir())
  })
}, { immediate: true })

// Deck popover menus (single open menu at a time, anchored upward inside deck)
const menuRoots = {}
const rangeStart = ref(1)
const rangeEnd = ref(5)

const repeatMode = computed(() => unref(bag.repeatMode) || 'off')
const repeatOptions = computed(() => [
  { value: 'off', label: t('quran.repeatOff') },
  { value: 'ayah', label: t('quran.repeatAyah') },
  { value: 'range', label: t('quran.repeatRange') },
  { value: 'surah', label: t('quran.repeatSurah') },
])
const repeatMenuActiveLabel = computed(() => repeatOptions.value.find(o => o.value === repeatMode.value)?.label || t('quran.repeatOff'))
const repeatTriggerText = computed(() => {
  if (repeatMode.value === 'off') return `${t('quran.repeatLabel')}: ${t('quran.timerOff')}`
  return repeatMenuActiveLabel.value
})
const sleepMinutesValue = computed(() => Number(unref(bag.sleepMinutes) || 0))
const sleepTriggerAria = computed(() => `${t('quran.sleep')}: ${sleepMinutesValue.value > 0 ? t('quran.sleepN', { n: sleepMinutesValue.value }) : t('quran.timerOff')}`)

function setMenuRoot(type, el) {
  if (el) menuRoots[type] = el
  else delete menuRoots[type]
}
function toggleMenu(type) {
  openMenu.value = openMenu.value === type ? null : type
  if (openMenu.value === 'repeat' && repeatMode.value === 'range') {
    syncRangeDraft()
    rangeEditing.value = true
  }
}
function closeMenu(restoreFocus = false) {
  const prev = openMenu.value
  openMenu.value = null
  rangeEditing.value = false
  if (restoreFocus && prev && rootEl.value) {
    nextTick(() => rootEl.value?.querySelector(`.studio-${prev}-trigger`)?.focus())
  }
}
function syncRangeDraft() {
  const start = Number(rangeStart.value) || Number(playingNow.value || 1)
  const safeA = Math.min(maxVerseNumber.value, Math.max(1, start))
  rangeStart.value = safeA
  if (!Number(rangeEnd.value) || Number(rangeEnd.value) < safeA) {
    rangeEnd.value = Math.min(maxVerseNumber.value, safeA + 4)
  }
}
function onRepeatOption(value) {
  if (value === 'range') {
    const playingV = Number(playingNow.value || displayedVerses.value[0]?.verse || 1)
    rangeStart.value = Math.min(maxVerseNumber.value, Math.max(1, playingV))
    rangeEnd.value = Math.min(maxVerseNumber.value, rangeStart.value + 4)
    rangeEditing.value = true
    applyRangeDraft(false)
    return
  }
  rangeEditing.value = false
  if (typeof bag.setRepeatMode === 'function') bag.setRepeatMode(value)
  closeMenu()
}
function applyRangeDraft(shouldClose = true) {
  let a = Math.round(Number(rangeStart.value))
  let b = Math.round(Number(rangeEnd.value))
  if (!Number.isFinite(a) || a < 1) a = 1
  if (!Number.isFinite(b) || b < a) b = a
  a = Math.min(maxVerseNumber.value, a)
  b = Math.min(maxVerseNumber.value, b)
  rangeStart.value = a
  rangeEnd.value = b
  if (typeof bag.setAbRange === 'function') bag.setAbRange(a, b)
  else if (typeof bag.setRepeatMode === 'function') bag.setRepeatMode('range')
  if (shouldClose) closeMenu()
}
function chooseSpeed(sp) {
  if (QURAN_SPEEDS.includes(sp)) {
    if (typeof bag.setSpeed === 'function') bag.setSpeed(sp)
    else if (bag.playbackSpeed) bag.playbackSpeed.value = sp
  }
  closeMenu()
}
function chooseSleep(minutes) {
  if (typeof bag.setSleep === 'function') bag.setSleep(minutes)
  else if (bag.sleepMinutes) bag.sleepMinutes.value = minutes
  closeMenu()
}

function onDocPointerDown(e) {
  const type = openMenu.value
  if (!type) return
  const root = menuRoots[type]
  if (!root || !root.contains(e.target)) closeMenu()
}
function onDocKeyDown(e) {
  if (!openMenu.value) return
  if (e.key === 'Escape') {
    e.preventDefault()
    e.stopPropagation()
    closeMenu(true)
  }
}
function onMenuKeydown(e) {
  if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
  e.preventDefault()
  const items = [...(e.currentTarget?.querySelectorAll('[role="menuitemradio"]') || [])]
  if (!items.length) return
  const idx = items.indexOf(document.activeElement)
  const next = e.key === 'ArrowDown' ? (idx + 1) % items.length : (idx - 1 + items.length) % items.length
  items[next]?.focus()
}

onMounted(() => {
  document.addEventListener('pointerdown', onDocPointerDown, true)
  document.addEventListener('keydown', onDocKeyDown, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onDocPointerDown, true)
  document.removeEventListener('keydown', onDocKeyDown, true)
  paneRef.value?.removeEventListener('scroll', onPaneScroll)
  if (tafsirScrollTimer) clearTimeout(tafsirScrollTimer)
})
</script>

<style scoped>
.studio-mini { bottom: max(12px, env(safe-area-inset-bottom)); }
.mini-button {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-field bg-card text-heading hover:border-highlight hover:bg-panel;
}
.header-icon-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control border border-field bg-card text-heading hover:border-highlight hover:bg-panel;
}
.studio-surah-select {
  height: 44px;
  min-height: 44px;
  font-size: 1rem;
}
.studio-source-select {
  height: 44px;
  min-height: 44px;
  padding-inline: 0.65rem;
  font-size: 1rem;
}
.scope-btn { min-height: 44px; min-width: 44px; }
.size-btn {
  @apply inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-control text-sm font-semibold text-body hover:bg-panel hover:text-highlight disabled:opacity-35 focus-visible:outline focus-visible:outline-2 focus-visible:outline-focus;
}
.size-btn { font-size: 0.875rem; }

.studio-verse-scroll {
  max-height: clamp(240px, 38vh, 380px);
}
.recitation-studio--full .studio-verse-scroll {
  flex: 1 1 auto;
  min-height: 160px;
  max-height: none;
}
.player-verse {
  border-inline-start: 3px solid transparent;
  @apply rounded-control;
}
.player-verse--on {
  background-color: rgb(var(--highlight) / 0.14);
  border-inline-start-color: rgb(var(--highlight));
}
.player-verse-btn:hover {
  background-color: rgb(var(--panel) / 0.55);
}
.verse-ar { text-align: right; }
.pane-ar--0 { font-size: clamp(24px, 6.2vw, 32px); line-height: 2.05; }
.pane-ar--1 { font-size: clamp(28px, 7.2vw, 36px); line-height: 2.1; }
.pane-ar--2 { font-size: clamp(33px, 8.6vw, 46px); line-height: 2.1; }
.verse-tr { font-size: 1rem; line-height: 1.7; }
.tafsir-direct {
  border-color: rgb(var(--highlight));
}
.tafsir-text {
  font-size: 1.45rem;
  line-height: 2.05;
  color: rgb(var(--heading));
}
.quran-word {
  font-family: inherit;
  font-size: inherit;
  line-height: inherit;
}
.quran-word--active {
  background-color: rgb(var(--highlight) / 0.28);
  @apply rounded-control;
}

.studio-scrub {
  height: 44px;
  min-height: 44px;
  cursor: pointer;
}
.recitation-studio :focus-visible {
  outline: 2px solid rgb(var(--focus));
  outline-offset: 2px;
}
.transport-circle {
  @apply inline-flex h-12 w-12 min-h-12 min-w-12 shrink-0 items-center justify-center rounded-full border border-field bg-card text-heading hover:border-highlight hover:bg-panel disabled:opacity-35;
}
.studio-reciter-select {
  height: 44px;
  min-height: 44px;
  padding-inline: 0.75rem;
  font-size: 1rem;
}
.deck-btn {
  @apply inline-flex min-w-11 items-center justify-center gap-1.5 rounded-control border border-field bg-card px-2.5 text-xs font-semibold text-heading touch-manipulation hover:border-highlight;
}
.deck-btn--active {
  border-color: rgb(var(--highlight));
  background-color: rgb(var(--highlight) / 0.12);
  color: rgb(var(--heading));
}
/* Menus open ABOVE the deck row so they are never covered below small screens. */
.deck-menu {
  bottom: calc(100% + 8px);
  inset-inline-start: 0;
  min-width: 15rem;
  max-width: min(21rem, calc(100vw - 2rem));
  @apply rounded-card;
  border: 1px solid rgb(var(--divider));
  background-color: rgb(var(--card));
  padding: 0.375rem;
  color: rgb(var(--heading));
  box-shadow: 0 14px 34px rgb(0 0 0 / 0.32);
}
.deck-menu-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  min-height: 44px;
  min-width: 44px;
  padding-inline: 0.65rem;
  @apply rounded-control;
  text-align: start;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(var(--body));
}
.deck-menu-item:hover {
  background-color: rgb(var(--panel));
  color: rgb(var(--heading));
}
.deck-menu-item[aria-checked="true"] {
  background-color: rgb(var(--highlight) / 0.14);
  color: rgb(var(--heading));
}
.deck-menu :focus-visible {
  outline-color: rgb(var(--focus));
}
.deck-number-input {
  height: 44px;
  min-height: 44px;
  min-width: 44px;
  padding-inline: 0.5rem;
  font-size: 1rem;
}
</style>
