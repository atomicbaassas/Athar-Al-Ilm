<!-- One real mushaf page as a quiet printed book page. Arabic text comes verbatim from the source edition. -->
<template>
  <div
    ref="rootRef"
    class="space-y-3"
    :class="[
      isFullscreen && cssFullscreen ? 'mushaf-overlay fixed inset-0 overflow-y-auto p-3 sm:p-6' : '',
      isFullscreen ? 'mushaf-fullscreen' : '',
    ]"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <label class="flex items-center gap-2.5 text-sm font-medium text-heading">
        <span>{{ t('quran.page') }}</span>
        <input
          v-model.number="pageInput"
          type="number"
          min="1"
          max="604"
          inputmode="numeric"
          class="mushaf-page-input athar-control !h-11 !min-h-11 !w-20 text-center font-normal"
          @keydown.enter.prevent="jumpToPage"
          @change="jumpToPage"
        >
      </label>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="athar-chip !min-h-11"
          :class="withTranslation ? 'athar-chip--on' : ''"
          :aria-pressed="withTranslation ? 'true' : 'false'"
          @click="withTranslation = !withTranslation"
        >
          {{ t('quran.translation') }}
        </button>
        <button
          type="button"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-field bg-card text-heading"
          :title="t(isFullscreen ? 'quran.exitFullScreen' : 'quran.fullScreen')"
          :aria-label="t(isFullscreen ? 'quran.exitFullScreen' : 'quran.fullScreen')"
          @click="toggleFullscreen"
        >
          <i :class="['pi', isFullscreen ? 'pi-window-minimize' : 'pi-window-maximize']" aria-hidden="true" />
        </button>
      </div>
    </div>

    <AtharLoader v-if="loading" :style="{ minHeight: `${sheetHeight}px` }" :label="t('quran.pageN', { n: page })" />
    <p v-else-if="error" class="rounded-lg bg-danger-bg px-5 py-6 text-danger">{{ t('quran.loadError') }}</p>

    <div v-else class="mushaf-mat rounded-[14px] p-1.5 sm:p-4">
      <div
        ref="sheet"
        class="mushaf-sheet relative mx-auto max-w-2xl rounded-[12px] shadow-sm touch-pan-y"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
      >
        <div class="rounded-[10px] border border-field p-4 sm:p-8">
          <header class="mb-5 flex items-center justify-between border-b border-field pb-3 text-xs font-medium text-body">
            <span class="tabular-nums">{{ t('quran.page') }} {{ page }}</span>
            <span class="tabular-nums">{{ juz ? `${t('quran.juz')} ${juz}` : '' }}</span>
          </header>

          <div class="space-y-6">
            <section v-for="(group, gi) in groups" :key="group.chapter">
              <!-- One surah heading: Arabic name (already carries «سورة») with its English reading underneath. -->
              <div
                v-if="group.verses[0].verse === 1 || gi > 0"
                class="mb-5 rounded-lg border border-field bg-panel px-3 py-2.5 text-center"
              >
                <p class="font-arabic leading-loose text-heading mushaf-surah-ar" dir="rtl" lang="ar">
                  {{ surahRow(group.chapter)?.arabicname || surahName(group.chapter) }}
                </p>
                <p class="text-xs text-body">{{ surahName(group.chapter) }}</p>
              </div>

              <p
                dir="rtl"
                lang="ar"
                class="mushaf-arabic break-words text-heading"
                :style="{ fontSize: sizeStyle.fontSize }"
              ><template v-for="v in group.verses" :key="v.verse"><span class="verse-run">{{ v.arabic + ' ' }}</span><span class="mushaf-end">{{ toArabicDigits(v.verse) }}</span>{{ ' ' }}</template></p>

              <div v-if="withTranslation" class="mt-5 space-y-3 border-t border-field pt-4">
                <p
                  v-for="v in group.verses"
                  :key="v.verse"
                  class="text-base leading-[1.7] text-body"
                  :dir="translationLang === 'ar' ? 'rtl' : 'ltr'"
                  :lang="translationLang || 'en'"
                >
                  <span class="me-1.5 text-xs font-semibold tabular-nums text-heading">{{ group.chapter }}:{{ v.verse }}</span>
                  {{ v.translation }}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>

    <!-- Pager sits below the sheet so it never covers Arabic lines. -->
    <nav class="mushaf-pager flex items-center justify-between gap-2 rounded-xl border border-divider bg-card p-2" :aria-label="t('quran.pagesNav')">
      <button
        type="button"
        class="athar-btn-secondary !min-h-11 !gap-1 !px-3"
        :disabled="page <= 1"
        @click="emit('update:page', page - 1)"
      >
        <i class="pi pi-chevron-left text-xs rtl:rotate-180" aria-hidden="true" />
        <span>{{ t('quran.prevPage') }}</span>
      </button>
      <span class="mushaf-count shrink-0 tabular-nums text-body" aria-live="polite">{{ page }} / 604</span>
      <button
        type="button"
        class="athar-btn-secondary !min-h-11 !gap-1 !px-3"
        :disabled="page >= 604"
        @click="emit('update:page', page + 1)"
      >
        <span>{{ t('quran.nextPage') }}</span>
        <i class="pi pi-chevron-right text-xs rtl:rotate-180" aria-hidden="true" />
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
  /** Kept for callers that pass whether the player is visible. */
  docked: { type: Boolean, default: false },
})

const emit = defineEmits(['update:page'])

const { t } = useI18n({ useScope: 'global' })

const rawGroups = ref([])
const loading = ref(true)
const error = ref(false)
// A printed Mushaf page opens in Arabic alone unless the reader asks for translation here.
const withTranslation = ref(false)
const groups = computed(() => rawGroups.value)
const pageInput = ref(props.page)
let requestSeq = 0

// Arabic reading sizes grow with the reader's A−/A+ choice, not with a breakpoint pair.
const MUSHAF_SIZES = ['1.38rem', '1.62rem', '1.9rem']
const sizeStyle = computed(() => ({ fontSize: MUSHAF_SIZES[Math.min(2, Math.max(0, props.arabicSize))] }))

const firstChapter = computed(() => rawGroups.value[0]?.chapter || 1)
const firstVerse = computed(() => rawGroups.value[0]?.verses?.[0]?.verse || 1)
const juz = computed(() => juzForPosition(props.juzRefs, firstChapter.value, firstVerse.value))

const surahRow = chapter => props.surahs.find(row => Number(row.chapter) === Number(chapter))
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
    const lang = props.translationLang === 'none' ? 'en' : props.translationLang
    const trEdition = QURAN_EDITIONS[lang] || QURAN_EDITIONS.en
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

// In a right-to-left book a swipe to the right turns the next page.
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
    document.body.style.overflow = prevBodyOverflow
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
  if ((delta < 0 && props.page <= 1) || (delta > 0 && props.page >= 604)) return
  emit('update:page', props.page + delta)
}

watch([() => props.page, withTranslation, () => props.translationLang], () => {
  pageInput.value = props.page
  load()
}, { immediate: true })

watch(() => props.translationLang, (lang) => {
  if (lang === 'none') withTranslation.value = false
})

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
.mushaf-overlay { background: #ece6d6; z-index: 80; }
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
  --field: 202 188 152;
  --panel: 244 239 225;
  --divider: 218 207 178;
  background: #fdfbf4;
  padding: 6px;
}
:global([data-theme='dark'] .mushaf-mat) { background: #2b2718; }
:global([data-theme='dark'] .mushaf-sheet) { background: #f5f1e6; }
.verse-run {
  unicode-bidi: isolate;
  font-family: 'Amiri Quran', 'Traditional Arabic', serif;
}
.mushaf-arabic {
  font-family: 'Amiri Quran', 'Traditional Arabic', serif;
  line-height: 2.25;
  text-align: right;
}
/* Clean circular surah-marker ring: predictable in every browser, centred for 1–3 digits alike. */
.mushaf-end {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  width: 1.45em;
  height: 1.45em;
  border: 1.2px solid #9c7c3c;
  border-radius: 999px;
  font-family: 'Amiri Quran', 'Traditional Arabic', serif;
  font-size: 0.56em;
  line-height: 1;
  color: #7d5e22;
  direction: ltr;
  vertical-align: middle;
}

.mushaf-surah-ar { font-size: 26px; }
.mushaf-pager span { white-space: nowrap; }
.mushaf-count { font-size: 0.875rem; }
@media (min-width: 640px) { .mushaf-count { font-size: 0.9375rem; } }
@media (max-width: 380px) {
  .mushaf-pager button { padding-inline: 0.625rem !important; }
}

:deep(input[type='number']) { font-size: 1rem; }
</style>
