<!--
  The one settings sheet for reading and recitation. Render it with v-if inside the Quran page, which
  provides `quranReader`; it emits `close`. `modal` is for opening it over the open player.
  The page owns the audio: it watches `reciterId` and starts the same ayah again.
-->
<template>
  <SheetPanel :title="t('quran.settings.title')" :modal="modal" @close="emit('close')">
    <SegmentedControl
      :model-value="readView"
      :options="views"
      :label="t('quran.settings.view')"
      @update:model-value="setReadView"
    />

    <div>
      <label :for="reciterField" class="mb-2 block text-sm font-medium text-heading">{{ t('quran.reciterLabel') }}</label>
      <select :id="reciterField" v-model="reciterId" class="athar-control">
        <option v-for="reciter in QURAN_RECITERS" :key="reciter.id" :value="reciter.id">{{ locale === 'ar' ? reciter.labelAr : reciter.label }}</option>
      </select>
    </div>

    <SegmentedControl v-model="withArabic" :options="arabicChoices" :label="t('quran.settings.withArabic')" />

    <div>
      <SegmentedControl
        :model-value="repeatMode"
        :options="repeats"
        :label="t('quran.repeatLabel')"
        @update:model-value="setRepeatMode"
      />
      <form v-if="repeatMode === 'range'" novalidate class="mt-3 flex flex-wrap items-end gap-3" @submit.prevent="applyRange">
        <label class="min-w-0 flex-1 text-sm font-medium text-heading">
          <span class="mb-2 block">{{ t('quran.startAyahLabel') }}</span>
          <input v-model="from" type="number" inputmode="numeric" :min="first" :max="last" class="athar-control">
        </label>
        <label class="min-w-0 flex-1 text-sm font-medium text-heading">
          <span class="mb-2 block">{{ t('quran.endAyahLabel') }}</span>
          <input v-model="to" type="number" inputmode="numeric" :min="first" :max="last" class="athar-control">
        </label>
        <button type="submit" class="athar-btn-secondary w-full">{{ t('quran.applyRange') }}</button>
      </form>
    </div>

    <SegmentedControl
      :model-value="playbackSpeed"
      :options="speeds"
      :label="t('quran.speed')"
      @update:model-value="setSpeed"
    />

    <div>
      <label :for="sleepField" class="mb-2 block text-sm font-medium text-heading">{{ t('quran.sleep') }}</label>
      <select :id="sleepField" class="athar-control" :value="sleepMinutes" @change="setSleep(Number($event.target.value))">
        <option v-for="minutes in QURAN_SLEEP_MINUTES" :key="minutes" :value="minutes">
          {{ minutes ? t('quran.sleepN', { n: minutes }) : t('quran.timerOff') }}
        </option>
      </select>
    </div>

    <SegmentedControl
      v-if="reciterHasTiming(reciterId)"
      :model-value="modes.wordSync ? 'on' : 'off'"
      :options="onOff"
      :label="t('quran.modes.wordSync')"
      @update:model-value="toggleMode('wordSync')"
    />

    <fieldset class="min-w-0">
      <legend class="mb-2 text-sm font-medium text-heading">{{ t('quran.arabicSize') }}</legend>
      <!-- `aria-disabled`, not `disabled`: at either end the focus must stay in the panel. -->
      <div class="flex items-center gap-3">
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-field bg-card text-sm font-medium text-heading aria-disabled:opacity-40"
          :aria-disabled="quranArSize === 0"
          :aria-label="t('quran.smallerText')"
          @click="quranArSize > 0 && stepQuranSize(-1)"
        >A</button>
        <span class="h-[5px] flex-1 overflow-hidden rounded-full bg-track" aria-hidden="true">
          <span class="block h-full rounded-full bg-heading" :style="{ width: `${quranArSize * 50}%` }" />
        </span>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-field bg-card text-2xl font-medium text-heading aria-disabled:opacity-40"
          :aria-disabled="quranArSize === 2"
          :aria-label="t('quran.largerText')"
          @click="quranArSize < 2 && stepQuranSize(1)"
        >A</button>
      </div>
    </fieldset>

    <div v-if="DownloadControls && selectedChapter">
      <component
        :is="DownloadControls"
        :surah="selectedChapter"
        :reciter="reciterId"
        :translation="translationLang"
        :name="surahTitle(activeSurah, locale) || t('quran.offline.surahN', { n: selectedChapter })"
      />
      <RouterLink to="/quran/downloads" class="mt-2 flex min-h-11 items-center justify-center rounded-control text-sm font-medium text-heading underline underline-offset-4">
        {{ t('quran.offline.downloads') }}
      </RouterLink>
    </div>
  </SheetPanel>
</template>

<script setup>
import { computed, defineAsyncComponent, inject, ref, useId, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import SheetPanel from '@/components/common/SheetPanel.vue'
import { QURAN_RECITERS, QURAN_SLEEP_MINUTES, QURAN_SPEEDS, reciterHasTiming, surahTitle } from '@/api/quran'
import { OFFLINE_DOWNLOADS } from '@/utils/offlineSwitch'

// Only with downloads switched on, so the built site otherwise holds none of it.
const DownloadControls = OFFLINE_DOWNLOADS ? defineAsyncComponent(() => import('./DownloadControls.vue')) : null

defineProps({
  modal: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

const { t, locale } = useI18n({ useScope: 'global' })
const {
  modes,
  readView,
  reciterId,
  withArabic,
  repeatMode,
  abLoop,
  playbackSpeed,
  sleepMinutes,
  quranArSize,
  ayahs,
  setReadView,
  setRepeatMode,
  setAbRange,
  setSpeed,
  setSleep,
  toggleMode,
  stepQuranSize,
  selectedChapter,
  activeSurah,
  translationLang,
} = inject('quranReader')

const reciterField = useId()
const sleepField = useId()

const views = computed(() => [
  { value: 'cards', label: t('quran.settings.byAyah') },
  { value: 'mushaf', label: t('quran.settings.mushafPage') },
])
// Each language is named in itself, as in the translation picker.
const arabicChoices = computed(() => [
  { value: 'none', label: t('quran.settings.nothing') },
  { value: 'en', label: 'English', lang: 'en' },
  { value: 'sw', label: 'Kiswahili', lang: 'sw' },
  { value: 'tafsir', label: t('quran.settings.tafsir') },
])
const repeats = computed(() => [
  { value: 'off', label: t('quran.settings.off') },
  { value: 'ayah', label: t('quran.settings.ayah') },
  { value: 'range', label: t('quran.settings.range') },
  { value: 'surah', label: t('quran.settings.surah') },
])
const speeds = QURAN_SPEEDS.map((value) => ({ value, label: `${value}×` }))
const onOff = computed(() => [
  { value: 'off', label: t('quran.settings.off') },
  { value: 'on', label: t('quran.settings.on') },
])

const first = computed(() => ayahs.value[0]?.verse ?? 1)
const last = computed(() => ayahs.value[ayahs.value.length - 1]?.verse ?? 1)

// The two boxes are the only state kept here: what is typed, until it is applied.
const from = ref('')
const to = ref('')
watch(() => [abLoop.start, abLoop.end], ([start, end]) => {
  from.value = start ?? ''
  to.value = end ?? ''
}, { immediate: true })

function applyRange() {
  if (from.value === '' || to.value === '') return
  const inSurah = (verse) => Math.min(last.value, Math.max(first.value, Math.round(verse)))
  const [start, end] = [inSurah(from.value), inSurah(to.value)].sort((a, b) => a - b)
  from.value = start
  to.value = end
  setAbRange(start, end)
}
</script>
