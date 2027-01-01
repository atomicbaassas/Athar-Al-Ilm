<template>
  <section id="quran" class="relative isolate overflow-hidden bg-band text-on-band">
    <div class="pattern-side side end" aria-hidden="true"></div>
    <div class="pattern-side side start" aria-hidden="true"></div>
    <div class="pattern-corner corner" aria-hidden="true"></div>
    <div class="mx-auto max-w-[1440px] px-gutter py-section">
      <div class="flex flex-wrap items-end justify-between gap-x-14 gap-y-4">
        <h2 class="m-0 max-w-[520px] flex-[1_1_420px] text-5xl font-medium leading-[1.15] tracking-[-0.02em] text-white">{{ t('home.quran.title') }}</h2>
        <p class="m-0 max-w-[480px] flex-[1_1_340px]">{{ t('home.quran.lead') }}</p>
      </div>

      <div lang="ar" dir="rtl" class="mt-[clamp(32px,4vw,56px)] text-center font-arabic text-[clamp(34px,5.6vw,80px)] leading-[2.05] text-white">
        <div v-for="(words, v) in ayat" :key="v">
          <template v-for="(word, w) in words" :key="w"><span :class="{ 'text-highlight': isLit(v + 1, w + 1) }">{{ word }}</span>{{ ' ' }}</template>
        </div>
      </div>
      <p class="mx-auto mb-0 mt-6 max-w-[660px] text-balance text-center text-lg">
        <template v-if="translation">{{ translation }}<br /></template>{{ t('home.quran.ref') }}
      </p>

      <div class="controls mt-[clamp(32px,4vw,52px)] flex flex-wrap items-center gap-x-9 gap-y-6 pt-7">
        <button type="button" class="flex min-h-[56px] items-center gap-3 rounded-full bg-white pe-[26px] ps-[22px] text-lg font-medium text-[#061238]" @click="toggle">
          <AtharLoader v-if="loading" inline :label="t('home.quran.loading')" />
          <svg v-else width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path :d="playing ? 'M3 2h4v14H3zM11 2h4v14h-4z' : 'M4 1.5v15l12-7.5z'" /></svg>
          {{ t(playing ? 'home.quran.pause' : 'home.quran.play') }}
        </button>
        <div role="group" :aria-label="t('quran.reciterLabel')" class="flex flex-[1_1_560px] flex-wrap gap-x-[22px]">
          <button
            v-for="r in reciters"
            :key="r.id"
            type="button"
            class="min-h-11 text-base underline-offset-[6px]"
            :class="r.id === reciterId ? 'text-highlight underline' : ''"
            :aria-pressed="r.id === reciterId ? 'true' : 'false'"
            @click="choose(r.id)"
          >{{ locale === 'ar' ? r.labelAr : SHORT[r.id] || r.label }}</button>
        </div>
      </div>
      <p v-if="failed" role="status" class="mb-0 mt-4 text-base text-highlight">{{ t('home.quran.failed') }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { activeWordAt, quranApi, splitAyahWords, wordSyncIdForReciter, wordSyncReciters } from '@/api/quran'
// Al-Fatihah 1:1-2 and its translations, copied byte for byte from the editions the reader loads.
import verses from './verses.json'

const { t, locale } = useI18n({ useScope: 'global' })
const reciters = wordSyncReciters()
// The row has room for short names; the reader shows them in full.
const SHORT = {
  Abdullah_Humeid: 'Humeid',
  Abdul_Basit_Murattal_192kbps: 'Abdul Basit',
  'Abdurrahmaan_As-Sudais_192kbps': 'As-Sudais',
  'Abu_Bakr_Ash-Shaatree_128kbps': 'Ash-Shatri',
  Hani_Rifai_192kbps: 'Ar-Rifai',
  Husary_128kbps: 'Al-Husary',
  Minshawy_Murattal_128kbps: 'El-Minshawi',
  'Saood_ash-Shuraym_128kbps': 'Ash-Shuraym',
  'Yasser_Ad-Dussary_128kbps': 'Al-Dosari',
}
const ayat = verses.ar.map(splitAyahWords)
const translation = computed(() => verses[locale.value === 'ar' ? '' : locale.value]?.join('. ').concat('.'))

const reciterId = ref(reciters[0].id)
const playing = ref(false)
const loading = ref(false)
const failed = ref(false)
const lit = ref(null)

let audio = null
let timings = []
let raf = 0
let run = 0

// Some recordings give one segment for a whole ayah; then the line lights, not a guessed word.
function isLit(verse, word) {
  if (lit.value?.verse !== verse) return false
  const segments = timings.find((v) => v.verse === verse)?.segments || []
  return segments.length < ayat[verse - 1].length || lit.value.wordIndex === word
}

function stop() {
  run += 1
  cancelAnimationFrame(raf)
  audio?.pause()
  audio = null
  playing.value = loading.value = false
  lit.value = null
}

function follow() {
  cancelAnimationFrame(raf)
  const ms = audio.currentTime * 1000
  if (ms >= timings[timings.length - 1].timestampTo) return stop()
  lit.value = activeWordAt(ms, timings)
  raf = requestAnimationFrame(follow)
}

async function toggle() {
  if (loading.value) return stop()
  if (playing.value) {
    cancelAnimationFrame(raf)
    audio.pause()
    playing.value = false
    return
  }
  const mine = ++run
  failed.value = false
  try {
    if (!audio) {
      loading.value = true
      const reciter = reciters.find((r) => r.id === reciterId.value)
      const timing = await quranApi.getChapterTiming(1, wordSyncIdForReciter(reciter))
      if (mine !== run) return
      timings = timing.verses.filter((v) => v.verse <= ayat.length)
      if (!timing.audioUrl || !timings.length) throw new Error('no timing')
      audio = new Audio(timing.audioUrl)
      audio.onended = stop
      audio.currentTime = timings[0].timestampFrom / 1000
    }
    await audio.play()
    if (mine !== run) return
    playing.value = true
    loading.value = false
    follow()
  } catch {
    if (mine !== run) return
    stop()
    failed.value = true
  }
}

function choose(id) {
  if (id === reciterId.value) return
  stop()
  failed.value = false
  reciterId.value = id
}

onBeforeUnmount(stop)
</script>

<style scoped>
.controls { border-top: 1px solid rgb(var(--band-line)); }
.side { position: absolute; z-index: -1; top: 50%; width: 236px; height: 356px; margin-top: -178px; }
.side.end { right: 0; }
.side.start { left: 0; transform: scaleX(-1); }
.corner { display: none; position: absolute; z-index: -1; right: 0; bottom: 0; width: 110px; height: 108px; }
@media (max-width: 1100px) { .side { display: none; } }
@media (max-width: 760px) { .corner { display: block; } }
</style>
