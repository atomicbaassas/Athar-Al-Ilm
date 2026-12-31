<template>
  <section v-if="transcript?.text" id="transcript" class="athar-card">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div class="min-w-0">
        <h2 class="text-xl font-medium text-heading">{{ t('lesson.transcriptTitle') }}</h2>
        <p class="mt-1 text-sm text-body">{{ t('lesson.transcriptDraftNote') }}</p>
      </div>
      <div class="flex flex-wrap gap-2 print:hidden">
        <button type="button" class="athar-btn-secondary" @click="downloadTxt">
          <i class="pi pi-download text-sm" aria-hidden="true" />
          {{ t('lesson.transcriptDownload') }}
        </button>
        <button type="button" class="athar-btn-secondary" @click="printHandout">
          <i class="pi pi-print text-sm" aria-hidden="true" />
          {{ t('lesson.transcriptPrint') }}
        </button>
      </div>
    </div>

    <div class="mt-5 max-h-[30rem] overflow-y-auto rounded-lg border border-divider bg-panel px-4 py-3">
      <div v-if="rows.length" class="space-y-2">
        <p v-for="(row, idx) in rows" :key="idx" class="flex gap-3 text-body leading-relaxed">
          <span v-if="row.start != null" class="shrink-0 font-mono text-sm text-faint">{{ fmtTime(row.start) }}</span>
          <span dir="auto" class="min-w-0">{{ row.text }}</span>
        </p>
      </div>
      <p v-else class="whitespace-pre-line text-body leading-relaxed" dir="auto">{{ transcript.text }}</p>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  transcript: { type: Object, default: null },
  title: { type: String, default: '' },
  subject: { type: String, default: '' },
  summary: { type: String, default: '' },
})
const { t } = useI18n()

const rows = computed(() => {
  const segs = props.transcript?.segments || []
  return segs
    .filter(s => s && String(s.text || '').trim())
    .map(s => ({ start: Number.isFinite(Number(s.start)) ? Number(s.start) : null, text: String(s.text).trim() }))
})

function fmtTime(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function esc(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function downloadTxt() {
  const text = props.transcript?.text || ''
  if (!text) return
  const blob = new Blob([`${props.title}\n\n${text}\n`], { type: 'text/plain;charset=utf-8' })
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
  const w = window.open('', '_blank', 'noopener,noreferrer')
  if (!w) return
  const body = rows.value.length
    ? rows.value.map(r => `<div class="seg">${r.start != null ? `<span class="ts">${esc(fmtTime(r.start))}</span>` : ''}<span dir="auto">${esc(r.text)}</span></div>`).join('')
    : `<p dir="auto">${esc(props.transcript?.text || '')}</p>`
  const html = `<!doctype html><html lang="sw"><head><meta charset="utf-8"><title>${esc(props.title)} — ${esc(t('lesson.transcriptPrint'))}</title>
<style>
@page{margin:18mm}
body{font-family:Georgia,'Times New Roman',serif;line-height:1.65;color:#111;max-width:760px;margin:0 auto;padding:24px}
h1{font-size:24px;margin:0 0 4px}
.sub{color:#555;margin:0 0 16px}
.summary{border-left:3px solid #0B3D2E;padding:8px 14px;margin:0 0 18px;background:#f6f7f5}
h2{font-size:18px;margin:24px 0 10px;border-bottom:1px solid #ccc;padding-bottom:4px}
.seg{display:flex;gap:12px;margin:0 0 8px}
.ts{font:12px/1.4 ui-monospace,monospace;color:#667;flex:0 0 44px;padding-top:3px}
.actions{margin:0 0 14px}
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
