<!-- One narration: reference, Arabic and translation on a card, folded explanation and benefits, actions, facts. -->
<template>
  <article
    class="min-w-0 touch-pan-y"
    :aria-busy="loading ? 'true' : undefined"
    @touchstart.passive="touchStart"
    @touchend.passive="touchEnd"
  >
    <header v-if="reference" class="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
      <h2 class="text-[30px] font-medium leading-tight text-heading"><bdi>{{ reference }}</bdi></h2>
      <div class="flex flex-wrap items-center gap-3">
        <span
          v-if="gradePill"
          class="rounded-full px-3 py-0.5 text-sm font-medium"
          :class="gradePill.tone === 'sahih' ? 'bg-panel text-heading' : 'bg-warn-bg text-warn'"
        >{{ gradePill.label }}</span>
        <p v-if="position" class="tabular-nums" aria-live="polite">{{ position }}</p>
      </div>
    </header>

    <div :key="reference" class="rounded-[10px] border border-divider bg-card px-[clamp(18px,2.6vw,36px)] pb-[30px] pt-[26px]">
      <AtharLoader v-if="loading" class="min-h-[300px]" :label="t('hadith.loadingHadith')" />
      <p v-else-if="error" class="py-8 text-center text-danger">{{ error }}</p>

      <template v-else>
        <p
          v-if="arabic"
          dir="rtl"
          lang="ar"
          class="font-arabic leading-[2.1] text-heading whitespace-pre-wrap text-start text-balance"
          :class="arSizeClass"
        >{{ arabic }}</p>

        <section v-if="translation || translationNote" class="mt-[18px] border-t border-divider pt-[18px]">
          <template v-if="translation">
            <h3 class="sr-only">{{ t('hadith.translationLabel') }}</h3>
            <p class="whitespace-pre-wrap text-pretty text-[19px]">{{ translation }}</p>
          </template>
          <p v-else>{{ translationNote }}</p>
        </section>

        <details v-if="benefits.length" class="mt-1.5">
          <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-heading underline underline-offset-4 [&::-webkit-details-marker]:hidden">{{ t('hadith.benefits') }}</summary>
          <ul class="list-disc space-y-2 pb-2 ps-6">
            <li v-for="(benefit, i) in benefits" :key="i">{{ benefit }}</li>
          </ul>
        </details>

        <details v-if="showExplanation && explanation" class="mt-1.5">
          <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-heading underline underline-offset-4 [&::-webkit-details-marker]:hidden">{{ t('hadith.explanation') }}</summary>
          <p class="whitespace-pre-wrap text-pretty pb-2">{{ explanation }}</p>
        </details>
        <p v-else-if="showExplanation && explanationNote" class="mt-3">{{ explanationNote }}</p>

        <details v-if="words.length" class="mt-1.5" dir="rtl" lang="ar">
          <summary class="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 font-medium text-heading underline underline-offset-4 [&::-webkit-details-marker]:hidden">{{ t('hadith.wordsMeanings', {}, { locale: 'ar' }) }}</summary>
          <dl class="space-y-2 pb-2">
            <div v-for="(item, i) in words" :key="i">
              <dt class="inline font-semibold text-heading">{{ item.word }}: </dt>
              <dd class="inline">{{ item.meaning }}</dd>
            </div>
          </dl>
        </details>
      </template>
    </div>

    <footer class="mt-5">
      <div class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div class="flex flex-wrap gap-2.5">
          <template v-if="!loading && !error">
            <button
              v-if="bookmarkable"
              type="button"
              class="athar-btn-secondary !px-[22px]"
              :class="saved ? '!border-heading !bg-panel' : ''"
              :aria-pressed="saved ? 'true' : 'false'"
              :title="t(saved ? 'hadith.unsave' : 'hadith.save')"
              @click="toggleSaved({ id: narrationId, title: saveTitle })"
            >{{ t('hadith.save') }}</button>
            <button type="button" class="athar-btn-secondary !px-[22px]" @click="copy">{{ copied ? t('hadith.copied') : t('hadith.copy') }}</button>
            <button type="button" class="athar-btn-secondary !px-[22px]" @click="share">{{ t('hadith.share') }}</button>
          </template>
        </div>
        <slot name="nav" />
      </div>
      <p v-if="bookmarkable && savedError" role="alert" class="mt-3 text-danger">{{ t('hadith.saveFailed') }}</p>

      <div class="mt-6 flex flex-wrap items-center gap-3 text-sm">
        <div class="flex items-center rounded-full border border-field bg-card text-heading" role="group" :aria-label="t('hadith.textSize')">
          <button type="button" class="min-h-11 min-w-11 px-3 disabled:opacity-60" :disabled="arabicSize === 0" @click="stepArabicSize(-1)" :aria-label="`A− ${t('hadith.smallerText')}`">A−</button>
          <button type="button" class="min-h-11 min-w-11 px-3 text-base disabled:opacity-60" :disabled="arabicSize === 2" @click="stepArabicSize(1)" :aria-label="`A+ ${t('hadith.largerText')}`">A+</button>
        </div>
        <slot name="extra" />
        <a v-if="creditUrl" :href="creditUrl" target="_blank" rel="noopener noreferrer" class="ms-auto inline-flex min-h-11 items-center gap-1 font-medium text-heading underline underline-offset-4">
          HadeethEnc.com
          <i class="pi pi-external-link" aria-hidden="true" />
        </a>
      </div>

      <dl v-if="facts.length || alsoBooks.length" class="mt-3 grid grid-cols-[minmax(4.5rem,auto)_1fr] gap-x-4 gap-y-2 text-sm">
        <template v-for="fact in facts" :key="fact.label">
          <dt>{{ fact.label }}</dt>
          <dd class="min-w-0 text-heading"><bdi>{{ fact.value }}</bdi></dd>
        </template>
        <template v-if="alsoBooks.length">
          <dt>{{ t('hadith.alsoIn') }}</dt>
          <dd class="min-w-0 space-y-1 text-heading">
            <div v-for="(entry, i) in alsoBooks" :key="i"><bdi>{{ entry }}</bdi></div>
          </dd>
        </template>
      </dl>
      <p v-if="note" class="mt-3 text-sm">{{ note }}</p>
    </footer>
  </article>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AtharLoader from '@/components/common/AtharLoader.vue'
import { gradeTone } from './citations.js'
import { arabicSize, isSaved, savedError, stepArabicSize, toggleSaved } from './savedHadith.js'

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
  position: { type: String, default: '' },
})

const emit = defineEmits(['next', 'prev'])

const { t } = useI18n({ useScope: 'global' })

const arSizeClass = computed(() => ['text-[clamp(18px,1.6vw,23px)]', 'text-[clamp(20px,1.9vw,27px)]', 'text-[clamp(24px,2.3vw,33px)]'][arabicSize.value])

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
