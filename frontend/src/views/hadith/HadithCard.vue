<!--
  One narration. As the reader it is a whole screen: heading, Arabic and translation, with
  explanation, benefits and word meanings in place (phones) or in a side panel (wide screens).
  `listed` is the shorter card used when several are shown together, as in search results.
-->
<template>
  <article
    class="min-w-0 touch-pan-y"
    :aria-busy="loading ? 'true' : undefined"
    @touchstart.passive="touchStart"
    @touchend.passive="touchEnd"
  >
    <template v-if="listed">
      <header class="mb-3.5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 class="text-3xl font-medium leading-tight text-heading"><bdi>{{ reference }}</bdi></h2>
        <span v-if="grade" data-pill class="rounded-full px-3 py-0.5 text-sm font-medium" :class="gradeClass">{{ grade }}</span>
      </header>
      <div class="rounded-card border border-divider bg-card px-[clamp(18px,2.6vw,36px)] pb-[30px] pt-[26px]">
        <p v-if="arabic" dir="rtl" lang="ar" class="font-arabic leading-[2.1] text-heading whitespace-pre-wrap text-start text-balance" :class="arSizeClass">{{ arabic }}</p>
        <p v-if="translation" class="mt-[18px] whitespace-pre-wrap text-pretty border-t border-divider pt-[18px] text-lg">{{ translation }}</p>
      </div>
      <footer class="mt-5">
        <div class="flex flex-wrap gap-2.5">
          <button
            v-if="bookmarkable"
            type="button"
            class="athar-btn-secondary !px-[22px]"
            :class="saved ? '!border-heading !bg-panel' : ''"
            :aria-pressed="saved ? 'true' : 'false'"
            :title="t(saved ? 'hadith.unsave' : 'hadith.save')"
            @click="save"
          >{{ t('hadith.save') }}</button>
          <button type="button" class="athar-btn-secondary !px-[22px]" @click="copy">{{ copied ? t('hadith.copied') : t('hadith.copy') }}</button>
          <button type="button" class="athar-btn-secondary !px-[22px]" @click="share">{{ t('hadith.share') }}</button>
          <slot name="nav" />
        </div>
        <p v-if="bookmarkable && savedError" role="alert" class="mt-3 text-danger">{{ t('hadith.saveFailed') }}</p>
        <HadithFacts v-if="facts.length" class="mt-4" :facts="facts" />
      </footer>
    </template>

    <template v-else>
      <HadithReaderBar
        v-if="!wide"
        :name="reader.name"
        :ready="ready"
        :bookmarkable="bookmarkable"
        :saved="saved"
        @back="reader.back()"
        @choose="reader.choose()"
        @save="save"
        @share="share"
        @settings="reader.settingsOpen = true"
      />

      <!-- The bottom room below 1024px is for the fixed previous and next bar. -->
      <div class="pb-[84px] lg:flex lg:min-h-[calc(100dvh-4.5rem)] lg:items-stretch lg:pb-0">
        <div class="px-5 pt-4 lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:px-7 lg:pt-8 xl:px-11">
          <header class="mb-3.5 flex gap-2.5" :class="titled ? 'flex-col lg:flex-col-reverse lg:items-start' : 'flex-wrap items-center justify-between'">
            <h1 class="font-medium text-heading" :class="titled ? 'text-2xl leading-snug text-pretty' : 'text-3xl'" dir="auto">{{ title }}</h1>
            <div v-if="grade || attribution" class="flex flex-wrap gap-2">
              <span v-if="grade" data-pill class="rounded-full px-3 py-0.5 text-sm font-medium" :class="gradeClass" dir="auto">{{ grade }}</span>
              <span v-if="attribution" data-pill class="rounded-full bg-panel px-3 py-0.5 text-sm font-medium text-heading" dir="auto">{{ attribution }}</span>
            </div>
          </header>

          <SegmentedControl
            v-if="!wide && sections.length"
            class="mb-4"
            :model-value="current"
            :options="[{ value: 'hadith', label: t('hadith.title') }, ...sections]"
            :label="t('hadith.show')"
            hide-label
            @update:model-value="emit('update:section', $event)"
          />

          <p v-if="copied" role="status" class="mb-3 text-sm">{{ t('hadith.copied') }}</p>
          <p v-if="bookmarkable && savedError" role="alert" class="mb-3 text-danger">{{ t('hadith.saveFailed') }}</p>

          <AtharLoader v-if="loading" class="min-h-[300px]" :label="t('hadith.loadingHadith')" />
          <p v-else-if="error" class="py-8 text-center text-danger">{{ error }}</p>
          <div v-else v-show="wide || current === 'hadith'" data-hadith-text>
            <p v-if="arabic" dir="rtl" lang="ar" class="font-arabic leading-[2] text-heading whitespace-pre-wrap text-start" :class="arSizeClass">{{ arabic }}</p>
            <section v-if="translation || translationNote" class="mt-3 border-t border-divider pt-3 lg:mt-5 lg:pt-5">
              <template v-if="translation">
                <h2 class="sr-only">{{ t('hadith.translationLabel') }}</h2>
                <p class="whitespace-pre-wrap text-pretty" dir="auto">{{ translation }}</p>
              </template>
              <p v-else>{{ translationNote }}</p>
            </section>
            <p v-if="explanationNote" class="mt-3 text-sm">{{ explanationNote }}</p>
            <HadithFacts v-if="!(wide && sections.length)" class="mt-5" v-bind="factsProps" />
          </div>

          <!-- Wide screens: the actions stay at the foot of the window. Phones: only the pager, which is fixed. -->
          <div class="lg:sticky lg:bottom-[var(--hadith-lift,0px)] lg:mt-auto lg:flex lg:flex-wrap lg:items-center lg:gap-2.5 lg:bg-page lg:py-6">
            <HadithReaderBar
              v-if="wide"
              inline
              :ready="ready"
              :bookmarkable="bookmarkable"
              :saved="saved"
              @save="save"
              @share="share"
              @settings="reader.settingsOpen = true"
            />
            <slot name="nav" :wide="wide" />
          </div>
        </div>

        <component
          :is="wide ? 'aside' : 'div'"
          v-if="sections.length"
          class="px-5 lg:w-[320px] lg:shrink-0 lg:border-s lg:border-divider lg:bg-card lg:px-7 lg:py-6 xl:w-[360px]"
          :aria-label="wide ? t('hadith.about') : undefined"
        >
          <SegmentedControl
            v-if="wide"
            class="mb-4"
            :model-value="shownSection"
            :options="sections"
            :label="t('hadith.show')"
            hide-label
            @update:model-value="emit('update:section', $event)"
          />
          <p v-if="explanation" v-show="shownSection === 'explanation'" data-section="explanation" class="whitespace-pre-wrap text-pretty" dir="auto">{{ explanation }}</p>
          <ul v-if="benefits.length" v-show="shownSection === 'benefits'" data-section="benefits" class="list-disc space-y-2 ps-6">
            <li v-for="(benefit, i) in benefits" :key="i" dir="auto">{{ benefit }}</li>
          </ul>
          <dl v-if="words.length" v-show="shownSection === 'words'" data-section="words" class="space-y-2" dir="rtl" lang="ar">
            <div v-for="(item, i) in words" :key="i">
              <dt class="inline font-semibold text-heading">{{ item.word }}: </dt>
              <dd class="inline">{{ item.meaning }}</dd>
            </div>
          </dl>
          <HadithFacts v-if="wide" class="mt-5 border-t border-divider pt-3.5" v-bind="factsProps" />
        </component>
      </div>

      <HadithSettings
        v-if="reader.settingsOpen"
        :language="reader.language"
        :languages="reader.languages"
        :can-copy="ready"
        :copied="copied"
        @language="reader.setLanguage($event)"
        @copy="copy"
        @close="reader.settingsOpen = false"
      />
    </template>
  </article>
</template>

<script setup>
import { computed, inject, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import AtharLoader from '@/components/common/AtharLoader.vue'
import SegmentedControl from '@/components/common/SegmentedControl.vue'
import HadithFacts from './HadithFacts.vue'
import HadithReaderBar from './HadithReaderBar.vue'
import HadithSettings from './HadithSettings.vue'
import { gradeTone } from './citations.js'
import { arabicSize, isSaved, savedError, toggleSaved } from './savedHadith.js'
import { useWide } from './wide.js'

const props = defineProps({
  // How the narration is cited: used for the heading, copying, sharing and saving.
  reference: { type: String, default: '' },
  // The reader's own heading: the source's title (`titled`), or the short name a phone shows under the bar.
  heading: { type: String, default: '' },
  titled: { type: Boolean, default: false },
  grade: { type: String, default: '' },
  attribution: { type: String, default: '' },
  narrationId: { type: [String, Number], default: null },
  saveTitle: { type: String, default: '' },
  shareUrl: { type: String, default: '' },
  creditUrl: { type: String, default: '' },
  // The encyclopedia number, where the pager does not already show it.
  sourceRef: { type: String, default: '' },
  // True when the pager under a phone screen shows the reference.
  paged: { type: Boolean, default: false },
  bookmarkable: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
  arabic: { type: String, default: '' },
  translation: { type: String, default: '' },
  translationNote: { type: String, default: '' },
  benefits: { type: Array, default: () => [] },
  explanation: { type: String, default: '' },
  explanationNote: { type: String, default: '' },
  words: { type: Array, default: () => [] },
  facts: { type: Array, default: () => [] },
  alsoBooks: { type: Array, default: () => [] },
  note: { type: String, default: '' },
  section: { type: String, default: 'hadith' },
  listed: { type: Boolean, default: false },
})

const emit = defineEmits(['next', 'prev', 'update:section'])

const { t } = useI18n({ useScope: 'global' })
const wide = useWide()

// What the page around the reader knows: the name on the bar, the reading language, the open settings.
const reader = inject('hadithReader', () => reactive({
  name: '', language: '', languages: [], settingsOpen: false, back() {}, choose() {}, setLanguage() {},
}), true)

const arSizeClass = computed(() => ['text-[clamp(18px,1.6vw,23px)]', 'text-[clamp(21px,1.9vw,27px)]', 'text-[clamp(24px,2.3vw,33px)]'][arabicSize.value])

// The source's own word, whatever it is. Only a clearly "hasan" grade is marked apart.
const gradeClass = computed(() => (gradeTone(props.grade) === 'hasan' ? 'bg-warn-bg text-warn' : 'bg-panel text-heading'))

const title = computed(() => {
  if (props.titled) return props.heading || props.reference
  return (!wide.value && props.heading) || props.reference
})
const ready = computed(() => !props.loading && !props.error)

// Only what the source has. Word meanings are Arabic, and labelled in Arabic.
const sections = computed(() => (ready.value
  ? [
      props.explanation && { value: 'explanation', label: t('hadith.explanation') },
      props.benefits.length && { value: 'benefits', label: t('hadith.benefits') },
      props.words.length && { value: 'words', label: t('hadith.wordsMeanings', {}, { locale: 'ar' }), lang: 'ar' },
    ].filter(Boolean)
  : []))
const current = computed(() => (sections.value.some(s => s.value === props.section) ? props.section : 'hadith'))
// Beside the hadith there is always a section showing.
const shownSection = computed(() => (wide.value && current.value === 'hadith' ? sections.value[0]?.value : current.value))

const factsProps = computed(() => ({
  facts: props.facts,
  alsoBooks: props.alsoBooks,
  source: wide.value || !props.paged ? props.sourceRef : '',
  creditUrl: props.creditUrl,
  note: props.note,
}))

const saved = computed(() => props.narrationId != null && isSaved(props.narrationId))
const save = () => toggleSaved({ id: props.narrationId, title: props.saveTitle })

const copied = ref(false)
let copyTimer = null

const clipText = () => [props.reference, props.arabic, props.translation].filter(Boolean).join('\n\n')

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
  if (navigator.share) {
    try {
      await navigator.share({ text: clipText() })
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
