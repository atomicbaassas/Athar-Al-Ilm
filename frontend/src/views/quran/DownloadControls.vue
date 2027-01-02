<!--
  One surah by one reciter on this device: download, progress, cancel, continue and remove.
  Used by the reader's settings and, `compact`, by each row of the Downloads page.
  Loaded only with downloads switched on (utils/offlineSwitch.js). It never touches the player.
-->
<template>
  <div ref="root" class="space-y-2">
    <template v-if="view === 'running'">
      <p class="text-sm font-medium text-heading">{{ t('quran.offline.downloading', { percent }) }}</p>
      <ProgressBar :value="percent" :label="t('quran.offline.downloading', { percent })" />
      <button type="button" class="athar-btn-secondary w-full" @click="cancel">{{ t('quran.offline.cancel') }}</button>
    </template>

    <template v-else-if="view === 'ready'">
      <p class="text-sm font-medium text-heading">
        <i class="pi pi-check-circle me-1.5" aria-hidden="true" />{{ t('quran.offline.downloaded', { size }) }}
      </p>
      <template v-if="!compact">
        <p v-if="noHighlight" class="text-sm">{{ t('quran.offline.noHighlight') }}</p>
        <p class="text-sm">{{ t('quran.offline.notIncluded') }}</p>
        <template v-if="translationMissing">
          <p class="text-sm text-warn">{{ t('quran.offline.translationMissing') }}</p>
          <button type="button" class="athar-btn-secondary w-full" @click="start(translation)">{{ t('quran.offline.start') }}</button>
        </template>
      </template>
      <button type="button" class="athar-btn-secondary w-full" @click="asking = true">{{ t('quran.offline.remove') }}</button>
    </template>

    <template v-else-if="view === 'partial'">
      <p class="text-sm font-medium text-heading">{{ t('quran.offline.partial') }}</p>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="athar-btn-primary flex-1" @click="start(translation)">{{ t('quran.offline.continue') }}</button>
        <button type="button" class="athar-btn-secondary flex-1" @click="asking = true">{{ t('quran.offline.remove') }}</button>
      </div>
    </template>

    <template v-else-if="view === 'confirm'">
      <p class="font-medium text-heading">{{ t('quran.offline.sizeAbout', { size: estimate }) }}</p>
      <p class="text-sm">{{ t('quran.offline.notIncluded') }}</p>
      <p v-if="onMobileData" class="text-sm text-warn">{{ t('quran.offline.mobileData') }}</p>
      <div class="flex flex-wrap gap-3">
        <button type="button" class="athar-btn-primary flex-1" @click="start(translation)">{{ t('quran.offline.start') }}</button>
        <button type="button" class="athar-btn-secondary flex-1" @click="step = 'idle'">{{ t('quran.offline.notNow') }}</button>
      </div>
    </template>

    <AtharLoader v-else-if="view === 'checking'" class="min-h-[52px] !py-2" inline :label="t('quran.offline.checking')" />

    <button v-else-if="view === 'none'" type="button" class="athar-btn-secondary w-full" @click="offer">
      <i class="pi pi-download" aria-hidden="true" />
      {{ t('quran.offline.download') }}
    </button>

    <p v-if="error" class="text-sm text-danger" role="alert">{{ t(`quran.offline.errors.${error}`) }}</p>

    <Teleport to="body">
      <AppDialog v-if="asking" :title="t('quran.offline.removeTitle')" :close-label="t('announce.close')" @close="asking = false">
        <p>{{ t('quran.offline.removeText', { surah: name, reciter: reciterName, size }) }}</p>
        <template #actions>
          <button type="button" class="athar-btn-secondary" @click="asking = false">{{ t('quran.offline.keep') }}</button>
          <button type="button" class="athar-btn-danger" @click="remove">{{ t('quran.offline.remove') }}</button>
        </template>
      </AppDialog>
    </Teleport>
  </div>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/common/AppDialog.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import { getReciterById, reciterHasTiming } from '@/api/quran'
import { formatSize } from './offlineFormat'

const props = defineProps({
  surah: { type: Number, required: true },
  reciter: { type: String, required: true },
  /** 'en', 'sw' or 'none'. */
  translation: { type: String, default: 'none' },
  /** The surah's name, for the question before removing. */
  name: { type: String, required: true },
  /** A row of a list: the notes that would repeat on every row are left out. */
  compact: { type: Boolean, default: false },
  /** The stored record, when the page has read the list already. */
  known: { type: Object, default: undefined },
})
/** The list of downloads has changed. */
const emit = defineEmits(['change'])
const { t, locale } = useI18n({ useScope: 'global' })

const load = () => import('@/utils/offlineQuran')

/** What is stored: undefined until read, null when nothing is. */
const record = ref()
const step = ref('idle')
const running = ref(false)
const percent = ref(0)
const error = ref('')
const asking = ref(false)
const estimateBytes = ref(0)
let stop = null
// Raised when the surah or reciter changes, so a late answer about the last one is dropped.
let shown = 0

const view = computed(() => {
  if (running.value) return 'running'
  if (step.value !== 'idle') return step.value
  if (record.value === undefined) return 'reading'
  if (!record.value) return 'none'
  return record.value.state === 'ready' ? 'ready' : 'partial'
})
const size = computed(() => formatSize(record.value?.bytes || 0, locale.value))
const estimate = computed(() => formatSize(estimateBytes.value, locale.value))
const reciterName = computed(() => {
  const voice = getReciterById(props.reciter)
  return locale.value === 'ar' ? voice.labelAr : voice.label
})
// A reciter with one file a surah keeps the highlight: that file is what is stored.
const noHighlight = computed(() => reciterHasTiming(props.reciter) && !getReciterById(props.reciter).chapterAudioBase)
const translationMissing = computed(() => (
  props.translation !== 'none' && !record.value?.translations?.includes(props.translation)
))
const onMobileData = computed(() => (
  view.value === 'confirm' && Boolean(navigator.connection?.type === 'cellular' || navigator.connection?.saveData)
))

const which = () => ({ surah: props.surah, reciter: props.reciter })

async function read(mine) {
  try {
    const { getDownload } = await load()
    const found = await getDownload(which())
    if (mine === shown) record.value = found
  } catch {
    // Offered as not downloaded; pressing the button then says what is wrong.
    if (mine === shown) record.value = null
  }
}

async function offer() {
  const mine = shown
  error.value = ''
  step.value = 'checking'
  try {
    const offline = await load()
    if (!(await offline.isOfflineSupported())) throw Object.assign(new Error('unsupported'), { code: 'unsupported' })
    const [audio, app] = await Promise.all([offline.estimateSize(which()), offline.appSize()])
    if (mine !== shown) return
    estimateBytes.value = audio + app
    step.value = 'confirm'
  } catch (err) {
    if (mine !== shown) return
    step.value = 'idle'
    error.value = err.code || 'unsupported'
  }
}

/** Starts, continues or joins the download of what is shown. */
async function start(translation) {
  const mine = shown
  const download = { ...which(), translation }
  const control = new AbortController()
  stop = control
  error.value = ''
  step.value = 'idle'
  percent.value = 0
  running.value = true
  try {
    const { downloadSurah } = await load()
    await downloadSurah({
      ...download,
      signal: control.signal,
      onProgress: (progress) => { if (mine === shown) percent.value = Math.round(progress.fraction * 100) },
    })
  } catch (err) {
    if (mine === shown && err.code !== 'cancelled') error.value = err.code || 'unsupported'
  }
  if (mine === shown) {
    await read(mine)
    running.value = false
  }
  emit('change')
}

const cancel = () => stop?.abort()

async function remove() {
  const mine = shown
  asking.value = false
  // The question closes and Remove goes: the focus moves to what replaces it.
  following = true
  try {
    const { removeDownload } = await load()
    await removeDownload(which())
  } catch {
    error.value = 'unsupported'
  }
  await read(mine)
  emit('change')
}

// A download for the last surah or reciter carries on; only its Cancel button stops it.
watch(() => [props.surah, props.reciter], async () => {
  const mine = ++shown
  record.value = props.known
  step.value = 'idle'
  running.value = false
  error.value = ''
  asking.value = false
  if (props.known === undefined) await read(mine)
  if (mine === shown && record.value?.state === 'downloading') start('none')
}, { immediate: true })

watch(() => props.known, (known) => {
  if (known !== undefined && !running.value) record.value = known
})

// The button that was pressed goes away: the focus moves to the one that takes its place.
const root = ref(null)
let following = false
watch(view, async () => {
  following ||= Boolean(root.value?.contains(document.activeElement))
  if (!following) return
  await nextTick()
  // While the size is checked there is no button: wait for the next one.
  const next = root.value?.querySelector('button')
  if (!next) return
  following = false
  if (document.activeElement === document.body || root.value.contains(document.activeElement)) next.focus()
})
</script>
