<!-- One narration: HadeethEnc number, Arabic, translation, folded explanation and benefits, facts, tools. -->
<template>
  <article
    class="athar-card flex flex-col !p-0 overflow-hidden touch-pan-y"
    :aria-busy="loading ? 'true' : undefined"
    @touchstart.passive="touchStart"
    @touchend.passive="touchEnd"
  >
    <header v-if="reference" class="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-gray-100 px-4 py-3 sm:px-6">
      <h3 class="text-sm font-semibold tabular-nums text-gray-900"><bdi>{{ reference }}</bdi></h3>
      <span
        v-if="gradePill"
        class="rounded-md border px-2 py-0.5 text-xs font-semibold"
        :class="gradePill.tone === 'sahih' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'"
      >{{ gradePill.label }}</span>
    </header>

    <div v-if="loading" class="min-h-64 space-y-4 px-4 py-6 animate-pulse sm:px-6" aria-hidden="true">
      <div class="h-6 w-11/12 rounded bg-gray-100" />
      <div class="h-4 w-full rounded bg-gray-100" />
      <div class="h-4 w-2/3 rounded bg-gray-100" />
    </div>
    <p v-else-if="error" class="px-4 py-12 text-center text-sm text-red-600">{{ error }}</p>

    <template v-else>
      <div class="space-y-6 px-4 py-6 sm:px-6">
        <p
          v-if="arabic"
          dir="rtl"
          lang="ar"
          class="font-arabic leading-[2.1] text-gray-900 whitespace-pre-wrap text-start transition-[font-size]"
          :class="arSizeClass"
        >{{ arabic }}</p>

        <section v-if="translation || translationNote" class="space-y-2 border-t border-gray-100 pt-5">
          <template v-if="translation">
            <h4 class="text-xs font-semibold uppercase tracking-wide text-gray-500">{{ t('hadith.translationLabel') }}</h4>
            <p class="max-w-[70ch] text-base leading-relaxed text-gray-800 whitespace-pre-wrap text-pretty">{{ translation }}</p>
          </template>
          <p v-else class="text-sm text-gray-500">{{ translationNote }}</p>
        </section>
      </div>

      <details v-if="benefits.length" class="group border-t border-gray-100">
        <summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-brand hover:bg-gray-50 sm:px-6 [&::-webkit-details-marker]:hidden">
          {{ t('hadith.benefits') }}
          <ChevronDown class="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <ul class="max-w-[75ch] list-disc space-y-2 px-4 pb-5 ps-9 text-sm sm:text-base leading-relaxed text-gray-700 sm:px-6 sm:ps-11">
          <li v-for="(benefit, i) in benefits" :key="i">{{ benefit }}</li>
        </ul>
      </details>

      <details v-if="showExplanation && explanation" class="group border-t border-gray-100">
        <summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-brand hover:bg-gray-50 sm:px-6 [&::-webkit-details-marker]:hidden">
          {{ t('hadith.explanation') }}
          <ChevronDown class="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <p class="max-w-[75ch] px-4 pb-5 pt-1 text-sm sm:text-base leading-relaxed text-gray-700 whitespace-pre-wrap text-pretty sm:px-6">{{ explanation }}</p>
      </details>
      <p v-else-if="showExplanation && explanationNote" class="border-t border-gray-100 px-4 py-3 text-sm text-gray-500 sm:px-6">{{ explanationNote }}</p>

      <details v-if="words.length" class="group border-t border-gray-100" dir="rtl" lang="ar">
        <summary class="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-brand sm:px-6 [&::-webkit-details-marker]:hidden">
          {{ t('hadith.wordsMeanings', {}, { locale: 'ar' }) }}
          <ChevronDown class="w-4 h-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <dl class="space-y-2 px-4 pb-5 text-sm leading-relaxed sm:px-6">
          <div v-for="(item, i) in words" :key="i">
            <dt class="inline font-semibold text-gray-900">{{ item.word }}: </dt>
            <dd class="inline text-gray-700">{{ item.meaning }}</dd>
          </div>
        </dl>
      </details>

      <footer class="mt-auto space-y-4 border-t border-gray-100 bg-gray-50 px-4 py-4 sm:px-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center rounded-xl border border-gray-200 bg-white" role="group" :aria-label="t('hadith.textSize')">
            <button type="button" class="min-h-11 min-w-11 px-2 text-xs font-semibold text-gray-700 hover:text-brand" :disabled="arabicSize === 0" @click="stepArabicSize(-1)" :aria-label="t('hadith.smallerText')">A−</button>
            <span class="h-5 w-px bg-gray-100" aria-hidden="true" />
            <button type="button" class="min-h-11 min-w-11 px-2 text-sm font-semibold text-gray-700 hover:text-brand" :disabled="arabicSize === 2" @click="stepArabicSize(1)" :aria-label="t('hadith.largerText')">A+</button>
          </div>

          <div class="flex items-center gap-1">
            <button type="button" class="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-gray-700 hover:bg-white hover:text-brand" @click="copy">
              <Check v-if="copied" class="w-3.5 h-3.5 shrink-0 text-brand" aria-hidden="true" />
              <Copy v-else class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {{ copied ? t('hadith.copied') : t('hadith.copy') }}
            </button>
            <button type="button" class="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-xs font-semibold text-gray-700 hover:bg-white hover:text-brand" @click="share">
              <Share2 class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {{ t('hadith.share') }}
            </button>
            <button
              v-if="bookmarkable"
              type="button"
              class="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-lg hover:bg-white"
              :class="saved ? 'text-brand' : 'text-gray-500'"
              :aria-pressed="saved ? 'true' : 'false'"
              :aria-label="t(saved ? 'hadith.unsave' : 'hadith.save')"
              :title="t(saved ? 'hadith.unsave' : 'hadith.save')"
              @click="toggleSaved({ id: narrationId, title: saveTitle })"
            >
              <Bookmark class="w-5 h-5 shrink-0" :class="saved ? 'fill-current' : ''" aria-hidden="true" />
            </button>
          </div>
        </div>

        <dl v-if="facts.length || alsoBooks.length" class="grid grid-cols-[minmax(4.5rem,auto)_1fr] gap-x-4 gap-y-2 text-xs leading-5">
          <template v-for="fact in facts" :key="fact.label">
            <dt class="text-gray-500">{{ fact.label }}</dt>
            <dd class="min-w-0 text-gray-800"><bdi>{{ fact.value }}</bdi></dd>
          </template>
          <template v-if="alsoBooks.length">
            <dt class="text-gray-500">{{ t('hadith.alsoIn') }}</dt>
            <dd class="min-w-0 space-y-1 text-gray-800">
              <div v-for="(entry, i) in alsoBooks" :key="i"><bdi>{{ entry }}</bdi></div>
            </dd>
          </template>
        </dl>

        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-gray-500">
          <p v-if="note">{{ note }}</p>
          <a v-if="creditUrl" :href="creditUrl" target="_blank" rel="noopener noreferrer" class="min-h-11 inline-flex items-center gap-1 font-semibold text-brand hover:underline">
            HadeethEnc.com
            <ExternalLink class="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </footer>
    </template>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { Bookmark, Check, ChevronDown, Copy, ExternalLink, Share2 } from '@lucide/vue'
import { gradeTone } from './citations.js'
import { arabicSize, isSaved, stepArabicSize, toggleSaved } from './savedHadith.js'

const props = defineProps({
  reference: { type: String, default: '' },
  grade: { type: String, default: '' },
  narrationId: { type: [String, Number], default: null },
  saveTitle: { type: String, default: '' },
  shareUrl: { type: String, default: '' },
  creditUrl: { type: String, default: '' },
  bookmarkable: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  arabic: { type: String, default: '' },
  translation: { type: String, default: '' },
  translationNote: { type: String, default: '' },
  benefits: { type: Array, default: () => [] },
  explanation: { type: String, default: '' },
  explanationNote: { type: String, default: '' },
  showExplanation: { type: Boolean, default: true },
  words: { type: Array, default: () => [] },
  facts: { type: Array, default: () => [] },
  alsoBooks: { type: Array, default: () => [] },
  note: { type: String, default: '' },
})

const emit = defineEmits(['next', 'prev'])

const { t } = useI18n({ useScope: 'global' })

const arSizeClass = computed(() => ['text-[1.2rem]', 'text-[1.4rem]', 'text-[1.7rem]'][arabicSize.value])

const gradePill = computed(() => {
  const tone = gradeTone(props.grade)
  return tone ? { tone, label: props.grade } : null
})

const saved = computed(() => props.narrationId != null && isSaved(props.narrationId))

const copied = ref(false)
let copyTimer = null

function clipText() {
  return [props.reference, props.arabic, props.translation].filter(Boolean).join('\n\n')
}

async function copy() {
  try {
    await navigator.clipboard.writeText(clipText())
    copied.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => { copied.value = false }, 2000)
  } catch {
    /* clipboard unavailable */
  }
}

async function share() {
  const text = [props.reference, props.arabic, props.translation].filter(Boolean).join('\n\n')
  if (navigator.share) {
    try {
      await navigator.share({ text })
      return
    } catch {
      /* fall through to clipboard */
    }
  }
  copy()
}

// Swipe left/right on touch screens to page (mirrored for Arabic).
let startX = 0
let startY = 0
function touchStart(event) {
  const t = event.changedTouches?.[0]
  if (t) { startX = t.clientX; startY = t.clientY }
}
function touchEnd(event) {
  const t = event.changedTouches?.[0]
  if (!t) return
  const dx = t.clientX - startX
  const dy = t.clientY - startY
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return
  const fingerLeft = dx < 0
  const forward = document.documentElement.dir === 'rtl' ? !fingerLeft : fingerLeft
  emit(forward ? 'next' : 'prev')
}
</script>
