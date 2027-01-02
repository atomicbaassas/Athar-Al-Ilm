<template>
  <section v-if="clean.text" id="transcript" ref="sectionRef" class="athar-card scroll-mt-[6.5rem] space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div class="min-w-0 flex-1">
        <h2 class="text-2xl font-medium leading-tight text-heading">{{ t('lesson.transcriptTitle') }}</h2>
        <p class="mt-1 text-sm text-body">{{ t('lesson.transcriptDraftNote') }}</p>
      </div>
      <div class="flex shrink-0 flex-wrap gap-2 print:hidden">
        <button type="button" class="athar-btn-secondary !h-11 !min-h-11 !px-4 text-sm no-underline" @click="downloadTxt">
          <i class="pi pi-download text-sm" aria-hidden="true" />
          {{ t('lesson.transcriptDownload') }}
        </button>
        <button type="button" class="athar-btn-secondary !h-11 !min-h-11 !px-4 text-sm no-underline" @click="printHandout">
          <i class="pi pi-print text-sm" aria-hidden="true" />
          {{ t('lesson.transcriptPrint') }}
        </button>
      </div>
    </div>

    <div class="space-y-2">
      <!-- Single clean toolbar: SearchBox plus its clear control. -->
      <div class="flex flex-wrap items-center gap-2 print:hidden">
        <SearchBox
          v-model="query"
          class="min-w-0 flex-1"
          :label="t('lesson.transcriptSearchLabel')"
        >
          <button
            v-if="query"
            type="button"
            class="-me-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-body hover:text-heading"
            :aria-label="t('lesson.clearSearch')"
            :title="t('lesson.clearSearch')"
            @click="query = ''"
          >
            <i class="pi pi-times text-sm" aria-hidden="true" />
          </button>
        </SearchBox>
        <span class="shrink-0 text-xs tabular-nums text-body" aria-live="polite">
          {{ visibleRows.length }} / {{ clean.paragraphs.length }}
        </span>
      </div>
    </div>

    <EmptyState
      v-if="query.trim() && !visibleRows.length"
      :title="t('lesson.transcriptNoMatch')"
      :description="query.trim()"
      class="!py-8"
    />

    <!-- Page-level prose, never a grey nested scrollbar box of 2-second ASR fragments. -->
    <ol v-else class="divide-y divide-divider border-t border-divider" :aria-label="t('lesson.transcriptTitle')">
      <li
        v-for="(row, idx) in visibleRows"
        :key="`${row.start ?? idx}-${idx}`"
        class="py-4 first:pt-5 last:pb-1"
        :class="rowKey(row, idx) === activeKey ? 'rounded-control bg-panel/55 px-3 -mx-3' : ''"
      >
        <div class="flex items-baseline gap-3 sm:gap-4">
          <button
            v-if="row.start !== null"
            type="button"
            class="transcript-time -my-2 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 text-sm font-medium tabular-nums"
            :class="isCurrentAudio && rowKey(row, idx) === activeKey ? 'text-hit' : 'text-body hover:text-heading'"
            :aria-label="t('lesson.transcriptJump', { time: formatAudioTime(row.start) })"
            :title="t('lesson.transcriptJump', { time: formatAudioTime(row.start) })"
            @click="onPlayFrom(row)"
          >
            <i class="pi pi-play text-xs" aria-hidden="true" />
            <span dir="ltr">{{ formatAudioTime(row.start) }}</span>
          </button>

          <p dir="auto" class="min-w-0 flex-1 text-base leading-[1.85] text-heading">
            <template v-for="(part, pi) in partsFor(row.text)" :key="pi">
              <mark v-if="part.hit" class="rounded-control px-0.5 bg-highlight/60 text-heading">{{ part.text }}</mark>
              <span v-else>{{ part.text }}</span>
            </template>
          </p>
        </div>
      </li>
    </ol>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import SearchBox from '@/components/common/SearchBox.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime } from '@/utils/lessonAudio'
import { cleanTranscript } from '@/utils/transcriptClean'

const props = defineProps({
  transcript: { type: Object, default: null },
  title: { type: String, default: '' },
  subject: { type: String, default: '' },
  summary: { type: String, default: '' },
  audioUrl: { type: String, default: '' },
})
const emit = defineEmits(['seek'])
const { t } = useI18n()
const player = usePlayerStore()
const query = ref('')

const clean = computed(() => cleanTranscript(props.transcript))
const allRows = computed(() => clean.value.paragraphs || [])
const visibleRows = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return allRows.value
  return allRows.value.filter(r => r.text.toLowerCase().includes(q))
})

const isCurrentAudio = computed(() => (
  !!props.audioUrl && player.current?.url === props.audioUrl
))

const activeKey = computed(() => {
  if (!isCurrentAudio.value || !props.audioUrl) return null
  const pos = player.position || 0
  const timed = allRows.value.filter(r => r.start !== null)
  if (!timed.length) return null
  // Last paragraph whose start has been reached (handles sparse sections cleanly).
  const reached = timed.filter(r => r.start <= pos + 0.5)
  const target = reached.length ? reached[reached.length - 1] : timed[0]
  return rowKey(target)
})

function rowKey(row) {
  return `${row.start}::${String(row.text || '').slice(0, 32)}`
}

function partsFor(text) {
  const q = query.value.trim().toLowerCase()
  if (!q) return [{ text, hit: false }]
  const source = String(text || '')
  const low = source.toLowerCase()
  const parts = []
  let pos = 0
  while (pos < source.length) {
    const idx = low.indexOf(q, pos)
    if (idx === -1) {
      parts.push({ text: source.slice(pos), hit: false })
      break
    }
    if (idx > pos) parts.push({ text: source.slice(pos, idx), hit: false })
    parts.push({ text: source.slice(idx, idx + q.length), hit: true })
    pos = idx + q.length
  }
  return parts
}

function onPlayFrom(row) {
  if (row.start === null || row.start === undefined) return
  emit('seek', Number(row.start))
}

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function downloadTxt() {
  const text = clean.value.text || props.transcript?.text || ''
  if (!text) return
  const blob = new Blob([`${props.title || ''}\n${props.subject || ''}\n\n${text}\n`], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${(props.title || 'transcript').replace(/[^a-z0-9\-_]+/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '') || 'transcript'}.txt`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function printHandout() {
  const w = window.open('', '_blank')
  if (!w) return
  w.opener = null
  const body = allRows.value.length
    ? allRows.value.map((r) => `
        <p class="para" dir="auto">${r.start !== null ? `<span class="ts">${esc(formatAudioTime(r.start))}</span>` : ''}${esc(r.text)}</p>
      `).join('')
    : `<p dir="auto">${esc(clean.value.text)}</p>`
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(props.title)} — ${esc(t('lesson.transcriptPrint'))}</title>
<style>
@page{margin:18mm}
body{font-family:Georgia,'Amiri','Times New Roman',serif;line-height:1.75;color:#111;max-width:720px;margin:0 auto;padding:24px}
h1{font-size:24px;margin:0 0 4px}
.sub{color:#555;margin:0 0 16px;font-size:15px}
.summary{border-left:3px solid #061238;padding:8px 14px;margin:0 0 20px;background:#f5f6f5}
h2{font-size:18px;margin:0 0 14px;border-bottom:1px solid #bbb;padding-bottom:6px}
.para{margin:0 0 14px;font-size:16px;text-align:start}
.ts{font:12px/1.6 ui-monospace,monospace;color:#667;margin-right:10px}
.actions{margin:0 0 16px}
@media print{.actions{display:none}}
</style></head><body>
<div class="actions"><button onclick="window.print()">${esc(t('lesson.transcriptPrint'))}</button></div>
<h1 dir="auto">${esc(props.title)}</h1>
<p class="sub" dir="auto">${esc(props.subject)}</p>
${props.summary ? `<p class="summary" dir="auto">${esc(props.summary)}</p>` : ''}
<h2>${esc(t('lesson.transcriptTitle'))}</h2>
${body}
<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),250))<\/script>
</body></html>`
  w.document.open()
  w.document.write(html)
  w.document.close()
}
</script>

<style scoped>
@reference '../../assets/main.css';
.transcript-time {
  @apply touch-manipulation;
}
.text-hit {
  color: rgb(var(--link-hover));
  font-weight: 600;
}
</style>
