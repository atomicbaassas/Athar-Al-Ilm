<!-- One real mushaf page as a printed book page. Arabic text comes verbatim from the source edition. -->
<template>
  <div
    ref="rootRef"
    class="space-y-4"
    :class="[
      isFullscreen && cssFullscreen ? 'mushaf-overlay fixed inset-0 z-[100] overflow-y-auto p-3 sm:p-6' : '',
      isFullscreen ? 'mushaf-fullscreen' : '',
    ]"
  >
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="athar-chip"
          :class="withTranslation ? 'athar-chip--on' : ''"
          :aria-pressed="withTranslation ? 'true' : 'false'"
          @click="withTranslation = !withTranslation"
        >
          {{ t('quran.showTranslation') }}
        </button>
        <button
          type="button"
          class="athar-btn-secondary !min-h-11 text-[15px]"
          :aria-pressed="isFullscreen ? 'true' : 'false'"
          @click="toggleFullscreen"
        >
          <i :class="['pi text-xs', isFullscreen ? 'pi-window-minimize' : 'pi-window-maximize']" aria-hidden="true" />
          {{ t(isFullscreen ? 'quran.exitFullScreen' : 'quran.fullScreen') }}
        </button>
      </div>

      <label class="flex items-center gap-2 font-medium text-heading">
        <span>{{ t('quran.page') }}</span>
        <input
          v-model.number="pageInput"
          type="number"
          min="1"
          max="604"
          inputmode="numeric"
          class="athar-control !w-24 text-center font-normal"
          @keydown.enter.prevent="jumpToPage"
          @change="jumpToPage"
        />
      </label>
    </div>

    <AtharLoader v-if="loading" :style="{ minHeight: `${sheetHeight}px` }" :label="t('quran.pageN', { n: page })" />
    <p v-else-if="error" class="rounded-lg bg-danger-bg px-5 py-6 text-danger">{{ t('quran.loadError') }}</p>

    <div v-else ref="sheet" class="mushaf-mat rounded-[14px] p-2.5 sm:p-5">
        <div
          class="mushaf-sheet relative mx-auto max-w-2xl rounded-lg p-2.5 sm:p-3 shadow-sm touch-pan-y"
          @touchstart.passive="onTouchStart"
          @touchend.passive="onTouchEnd"
        >
          <div class="rounded border-2 border-field px-3 pb-4 pt-3 sm:px-7 sm:pb-7 sm:pt-5">
            <header class="mb-5 flex items-center justify-between gap-3 rounded-md border border-field bg-panel px-3 py-2 text-[15px] font-medium text-heading">
              <span><bdi>{{ firstGroupSurahName }}</bdi></span>
              <span class="tabular-nums">{{ juz ? `${t('quran.juz')} ${juz}` : '' }}</span>
              <span class="tabular-nums">{{ page }}</span>
            </header>

            <div class="space-y-5">
              <section v-for="(group, gi) in groups" :key="group.chapter">
                <div
                  v-if="group.verses[0].verse === 1 || gi > 0"
                  class="mb-4 rounded border border-field bg-panel px-3 py-2 text-center"
                >
                  <p class="font-arabic text-lg sm:text-xl font-semibold text-heading" dir="rtl" lang="ar">
                    {{ surahArabic(group.chapter) }}
                  </p>
                  <p class="text-[15px] text-body">{{ surahName(group.chapter) }}</p>
                </div>

                <p
                  dir="rtl"
                  lang="ar"
                  class="mushaf-arabic leading-[2.4] text-heading break-words"
                  :class="sizeClass"
                  
                ><span v-for="v in group.verses" :key="v.verse" class="verse-run">{{ v.arabic + " " + "\u200F" + "(" + toArabicDigits(v.verse) + ")" + "\u200F" }} </span></p>

                <div v-if="withTranslation" class="mt-4 space-y-2.5 border-t border-field pt-4">
                  <p v-for="v in group.verses" :key="v.verse" class="text-base leading-relaxed text-body" :dir="translationLang === 'ar' ? 'rtl' : 'ltr'" :lang="translationLang || 'en'">
                    <span class="me-1.5 text-sm font-semibold tabular-nums text-heading">{{ group.chapter }}:{{ v.verse }}</span>
                    {{ v.translation }}
                  </p>
                </div>
              </section>
            </div>

            <footer class="mt-6 text-center text-[15px] font-semibold tabular-nums text-heading">
              {{ toArabicDigits(page) }}
            </footer>
          </div>
        </div>
      </div>

      <nav class="sticky z-10 flex items-center justify-between gap-2 rounded-lg border border-divider bg-card p-2 shadow-sm" :class="docked && !isFullscreen ? 'bottom-[92px]' : 'bottom-3'" :aria-label="t('quran.pagesNav')">
        <button type="button" class="athar-btn-secondary !gap-1.5 !px-3 sm:!px-6" :disabled="page <= 1" @click="emit('update:page', page - 1)">
          <i class="pi pi-chevron-right text-xs rtl:rotate-180" aria-hidden="true" />
          {{ t('quran.prevPage') }}
        </button>
        <span class="text-[15px] tabular-nums text-body" aria-live="polite">{{ page }} / 604</span>
        <button type="button" class="athar-btn-secondary !gap-1.5 !px-3 sm:!px-6" :disabled="page >= 604" @click="emit('update:page', page + 1)">
          {{ t('quran.nextPage') }}
          <i class="pi pi-chevron-left text-xs rtl:rotate-180" aria-hidden="true" />
        </button>
      </nav>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { QURAN_EDITIONS, groupMushafPage, juzForPosition, quranApi, toArabicDigits } from '@/api/quran'

const props = defineProps({
  page: { type: Number, required: true },
  pageRefs: { type: Array, default: () => [] },
  juzRefs: { type: Array, default: () => [] },
  surahs: { type: Array, default: () => [] },
  arabicSize: { type: Number, default: 1 },
  translationLang: { type: String, default: 'en' },
  /** The player dock is showing, so the page bar sits above it. */
  docked: { type: Boolean, default: false },
})

const emit = defineEmits(['update:page'])

const { t } = useI18n({ useScope: 'global' })

const rawGroups = ref([])
const loading = ref(false)
const error = ref(false)
const withTranslation = ref(false)
const pageInput = ref(props.page)
let requestSeq = 0

const groups = computed(() => withTranslation.value ? rawGroups.value : rawGroups.value.map(g => ({ ...g, verses: g.verses.map(v => ({ ...v, translation: '' })) })))
const sizeClass = computed(() => ['text-[1.3rem] sm:text-[1.45rem]', 'text-[1.5rem] sm:text-[1.75rem]', 'text-[1.75rem] sm:text-[2rem]'][props.arabicSize])

const firstChapter = computed(() => rawGroups.value[0]?.chapter || 1)
const firstVerse = computed(() => rawGroups.value[0]?.verses?.[0]?.verse || 1)
const firstGroupSurahName = computed(() => {
  const s = props.surahs.find(row => Number(row.chapter) === Number(firstChapter.value))
  return s ? (s.englishname || s.name) : `${t('quran.title')} ${firstChapter.value}`
})
const juz = computed(() => juzForPosition(props.juzRefs, firstChapter.value, firstVerse.value))

const groupText = group => group.verses.map(v => `${v.arabic} (${toArabicDigits(v.verse)})`).join(' ') 
const surahRow = chapter => props.surahs.find(row => Number(row.chapter) === Number(chapter))
const surahArabic = chapter => (surahRow(chapter) ? `سورة ${surahRow(chapter).arabicname}` : '')
const surahName = chapter => {
  const s = surahRow(chapter)
  return s ? `${chapter}. ${s.englishname || s.name}` : ''
}

// Turning a page keeps the sheet's height, so the buttons under it do not jump.
const sheet = ref(null)
const sheetHeight = ref(600)

async function load() {
  const mine = ++requestSeq
  sheetHeight.value = sheet.value?.offsetHeight || sheetHeight.value
  loading.value = true
  error.value = false
  try {
    const trEdition = QURAN_EDITIONS[props.translationLang] || QURAN_EDITIONS.en
    const [ar, tr] = await Promise.all([
      quranApi.getPage(QURAN_EDITIONS.ar.id, props.page),
      withTranslation.value ? quranApi.getPage(trEdition.id, props.page) : Promise.resolve(null),
    ])
    if (mine !== requestSeq) return
    rawGroups.value = groupMushafPage(ar, tr)
  } catch {
    if (mine !== requestSeq) return
    error.value = true
  } finally {
    if (mine === requestSeq) loading.value = false
  }
}

function jumpToPage() {
  const n = Number(pageInput.value)
  if (n >= 1 && n <= 604) emit('update:page', n)
  else pageInput.value = props.page
}

// In a right-to-left book the next page is turned from left to right.
let sx = 0
let sy = 0
function onTouchStart(e) {
  const p = e.changedTouches?.[0]
  if (p) { sx = p.clientX; sy = p.clientY }
}
function onTouchEnd(e) {
  const p = e.changedTouches?.[0]
  if (!p) return
  const dx = p.clientX - sx
  const dy = p.clientY - sy
  if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  // Swiping right advances an Arabic book.
  emit('update:page', dx > 0 ? props.page + 1 : props.page - 1)
}

const rootRef = ref(null)
const isFullscreen = ref(false)
const cssFullscreen = ref(false)

// Native Fullscreen API where available; CSS overlay fallback for iOS Safari.
async function toggleFullscreen() {
  if (isFullscreen.value) {
    isFullscreen.value = false
    cssFullscreen.value = false
    if (document.fullscreenElement) {
      try { await document.exitFullscreen() } catch { /* already exiting */ }
    }
    return
  }
  isFullscreen.value = true
  cssFullscreen.value = true
  try {
    if (document.fullscreenEnabled && rootRef.value?.requestFullscreen) {
      await rootRef.value.requestFullscreen()
      cssFullscreen.value = false
    }
  } catch {
    cssFullscreen.value = true
  }
}

function onFullscreenChange() {
  if (document.fullscreenElement) {
    isFullscreen.value = true
    cssFullscreen.value = false
  } else if (!cssFullscreen.value) {
    isFullscreen.value = false
  }
}

let prevBodyOverflow = ''
watch(isFullscreen, (on) => {
  if (on) {
    prevBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  } else {
    document.body.style.overflow = prevBodyOverflow
  }
})

function onKey(e) {
  if (e.key === 'Escape' && isFullscreen.value && cssFullscreen.value) {
    isFullscreen.value = false
    cssFullscreen.value = false
    return
  }
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
  if (e.target?.closest?.('input, textarea, select, [contenteditable]')) return
  e.preventDefault()
  // ArrowRight = forward in Arabic reading direction.
  const delta = e.key === 'ArrowRight' ? 1 : -1
  emit('update:page', props.page + delta)
}

watch([() => props.page, withTranslation, () => props.translationLang], () => {
  pageInput.value = props.page
  load()
}, { immediate: true })

onMounted(() => {
  window.addEventListener('keydown', onKey)
  document.addEventListener('fullscreenchange', onFullscreenChange)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey)
  document.removeEventListener('fullscreenchange', onFullscreenChange)
  document.body.style.overflow = prevBodyOverflow
})
</script>


<style>
.mushaf-overlay { background: #ece6d6; }
.mushaf-fullscreen:fullscreen { background: #ece6d6; overflow-y: auto; padding: 1rem 1.25rem 1.5rem; }
[data-theme='dark'] .mushaf-overlay,
[data-theme='dark'] .mushaf-fullscreen:fullscreen { background: rgb(var(--page)); }
.mushaf-fullscreen:fullscreen .mushaf-sheet { max-width: 56rem; }
</style>
<style scoped>
/* The page stays warm paper with dark ink in both modes, so the roles are fixed on it. */
.mushaf-mat { background: #e8e1cf; }
.mushaf-sheet {
  --heading: 6 18 56;
  --body: 63 74 107;
  --field: 191 176 138;
  --panel: 243 237 222;
  background: #fdfbf4;
}
:global([data-theme='dark'] .mushaf-mat) { background: #2b2718; }
:global([data-theme='dark'] .mushaf-sheet) { background: #efe8d6; }
.verse-run {
  display: inline;
  unicode-bidi: isolate;
  font-family: 'Amiri Quran', 'Traditional Arabic', serif;
}
</style>
