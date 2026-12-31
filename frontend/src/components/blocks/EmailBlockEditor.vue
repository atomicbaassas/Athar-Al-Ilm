<template>
  <div>
    <div class="flex items-center justify-between mb-3">
      <h2 class="text-sm font-semibold text-body">{{ t('admin.blocks.content') }}</h2>
      <span class="text-xs text-quiet">{{ t('admin.blocks.count', blocks.length) }}</span>
    </div>

    <!-- Block list — draggable reorder via the handle icon, up/down buttons kept as a fallback -->
    <VueDraggable v-model="blocks" handle=".drag-handle" tag="div" class="space-y-3" :animation="150">
      <template v-for="(block, idx) in blocks" :key="block.__key">
        <div class="border rounded-2xl overflow-hidden shadow-sm border-divider">
          <!-- Block header -->
          <div class="flex items-center gap-3 px-4 py-2.5 border-b border-divider bg-page">
            <span class="drag-handle cursor-grab active:cursor-grabbing text-quiet hover:text-heading" :title="t('admin.blocks.drag')">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M7 4a1 1 0 100 2 1 1 0 000-2zM7 9a1 1 0 100 2 1 1 0 000-2zM7 14a1 1 0 100 2 1 1 0 000-2zM13 4a1 1 0 100 2 1 1 0 000-2zM13 9a1 1 0 100 2 1 1 0 000-2zM13 14a1 1 0 100 2 1 1 0 000-2z"/></svg>
            </span>
            <span class="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-panel text-heading">
              {{ typeLabel(block.type) }}
            </span>
            <span class="text-xs text-quiet">#{{ idx + 1 }}</span>
            <div class="flex-1" />
            <div class="flex items-center gap-1">
              <button type="button" @click="moveBlock(idx, -1)" :aria-label="t('admin.blocks.moveUp')" :disabled="idx === 0"
                class="min-h-11 min-w-11 w-11 h-11 flex items-center justify-center rounded-lg text-quiet hover:text-body hover:bg-white/60 disabled:opacity-30 transition-colors">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7"/></svg>
              </button>
              <button type="button" @click="moveBlock(idx, 1)" :aria-label="t('admin.blocks.moveDown')" :disabled="idx === blocks.length - 1"
                class="min-h-11 min-w-11 w-11 h-11 flex items-center justify-center rounded-lg text-quiet hover:text-body hover:bg-white/60 disabled:opacity-30 transition-colors">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
              </button>
              <button type="button" @click="removeBlock(idx)" :aria-label="t('admin.blocks.remove')"
                class="min-h-11 min-w-11 w-11 h-11 flex items-center justify-center rounded-lg text-danger hover:bg-danger-bg transition-colors ms-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>
          </div>

          <!-- TEXT -->
          <template v-if="block.type === 'text'">
            <div class="bg-white px-5 py-4">
              <textarea :aria-label="t('admin.blocks.text')" v-model="block.body.text" :placeholder="t('admin.blocks.paragraphPlaceholder')" rows="4"
                class="w-full text-body leading-relaxed text-[1.05rem] resize-y bg-transparent border-0 focus:outline-none focus:ring-0 placeholder:text-quiet" />
            </div>
          </template>

          <!-- HEADER -->
          <template v-else-if="block.type === 'header'">
            <div class="bg-white px-5 py-4 space-y-2">
              <input :aria-label="t('admin.blocks.text')" v-model="block.body.text" :placeholder="t('admin.blocks.headingPlaceholder')"
                class="w-full font-semibold text-lg text-heading bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet" />
              <div class="flex items-center gap-2 text-xs">
                <span class="text-quiet">{{ t('admin.blocks.size') }}</span>
                <select v-model="block.body.level" :aria-label="t('admin.blocks.headingLevel')" class="border border-divider rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-navy/40">
                  <option value="h1">{{ t('admin.blocks.large') }}</option>
                  <option value="h2">{{ t('admin.blocks.regular') }}</option>
                </select>
              </div>
            </div>
          </template>

          <!-- IMAGE -->
          <template v-else-if="block.type === 'image'">
            <div class="bg-white p-4 space-y-3">
              <div v-if="block.body.url" class="rounded-xl overflow-hidden border border-divider">
                <img :src="block.body.url" :alt="block.body.alt || ''" class="w-full object-cover max-h-72" />
              </div>
              <div v-else class="rounded-xl border-2 border-dashed border-divider bg-page h-36 flex flex-col items-center justify-center gap-2 text-quiet text-sm">
                <svg class="w-8 h-8 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                <span>{{ t('admin.blocks.imageEmpty') }}</span>
              </div>
              <div class="flex gap-2">
                <input :aria-label="t('admin.blocks.url')" v-model="block.body.url" type="url" dir="ltr" :placeholder="t('admin.blocks.imageUrlPlaceholder')"
                  class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40" />
                <button type="button" @click="imageInputRefs[idx]?.click()" :disabled="imageUploading[idx]"
                  class="shrink-0 px-3 py-2 text-xs font-medium border border-navy/30 text-navy rounded-xl hover:bg-navy/5 disabled:opacity-60 transition-colors">
                  {{ imageUploading[idx] ? t('admin.blocks.uploading') : t('admin.blocks.upload') }}
                </button>
                <input :ref="el => imageInputRefs[idx] = el" type="file" accept="image/jpeg,image/png,image/webp,image/gif" class="hidden" @change="handleImageUpload(idx, $event)" />
              </div>
              <input :aria-label="t('admin.blocks.alt')" v-model="block.body.alt" :placeholder="t('admin.blocks.altPlaceholder')"
                class="w-full text-xs text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
              <input :aria-label="t('admin.blocks.linkAddress')" v-model="block.body.link" type="url" dir="ltr" :placeholder="t('admin.blocks.linkPlaceholder')"
                class="w-full text-xs text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
            </div>
          </template>

          <!-- BUTTON -->
          <template v-else-if="block.type === 'button'">
            <div class="bg-white px-5 py-4 space-y-2">
              <input :aria-label="t('admin.blocks.buttonLabel')" v-model="block.body.label" :placeholder="t('admin.blocks.buttonLabelPlaceholder')"
                class="w-full font-medium text-heading bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet" />
              <input :aria-label="t('admin.blocks.url')" v-model="block.body.url" dir="ltr" :placeholder="t('admin.blocks.buttonUrlPlaceholder', { tag: '{{verify_url}}' })"
                class="w-full text-sm text-navy font-mono bg-transparent border-0 border-t border-divider pt-2 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet placeholder:font-sans" />
            </div>
          </template>

          <!-- DIVIDER -->
          <template v-else-if="block.type === 'divider'">
            <div class="bg-white px-5 py-5">
              <hr class="border-divider" />
            </div>
          </template>

          <!-- SPACER -->
          <template v-else-if="block.type === 'spacer'">
            <div class="bg-white px-5 py-4 flex items-center gap-2 text-xs">
              <span class="text-quiet">{{ t('admin.blocks.heightLabel') }}</span>
              <input v-model.number="block.body.height" :aria-label="t('admin.blocks.heightAria')" type="number" min="0" max="200"
                class="w-20 border border-divider rounded-lg px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-navy/40" />
            </div>
          </template>
        </div>
      </template>
    </VueDraggable>

    <div v-if="blocks.length === 0" class="text-center text-quiet text-sm py-10 border-2 border-dashed border-divider rounded-2xl">
      {{ t('admin.blocks.empty') }}
    </div>

    <!-- Add block pills -->
    <div class="flex flex-wrap gap-2 pt-3">
      <button v-for="type in EMAIL_BLOCK_TYPES" :key="type.value" type="button" @click="addBlock(type.value)"
        class="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-divider hover:border-navy/30 hover:bg-navy/5 hover:text-navy text-xs font-medium text-quiet transition-colors">
        <svg class="w-3.5 h-3.5 shrink-0 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="type.icon" /></svg>
        + {{ t(type.labelKey) }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { VueDraggable } from 'vue-draggable-plus'
import { adminApi } from '@/api/admin'
import {
  EMAIL_BLOCK_TYPES, EMAIL_BLOCK_DEFAULTS,
} from './emailBlockKit'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
})
const emit = defineEmits(['update:modelValue', 'error'])
const { t, te } = useI18n()

// A type the editor does not know keeps its raw name.
function typeLabel(type) {
  const key = `admin.blocks.type.${type}`
  return te(key) ? t(key) : type
}

// Operate on the bound array in place (parent shares the same reference). Mutating
// array contents is reactive and does not trip Vue's prop-reassignment warning.
// VueDraggable needs a stable :key per item — since blocks don't carry a
// persistent id, assign one locally (not sent to the backend).
let keySeq = 0
for (const b of props.modelValue) {
  if (!b.__key) b.__key = ++keySeq
}
const blocks = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val),
})

const imageUploading = reactive({})
const imageInputRefs = ref([])

function emitUpdate() {
  emit('update:modelValue', blocks.value)
}

function addBlock(type) {
  blocks.value.push({ type, body: { ...EMAIL_BLOCK_DEFAULTS[type] }, __key: ++keySeq })
  emitUpdate()
}

function removeBlock(idx) {
  blocks.value.splice(idx, 1)
  emitUpdate()
}

function moveBlock(idx, dir) {
  const target = idx + dir
  if (target < 0 || target >= blocks.value.length) return
  const tmp = blocks.value[idx]
  blocks.value[idx] = blocks.value[target]
  blocks.value[target] = tmp
  emitUpdate()
}

async function handleImageUpload(idx, event) {
  const file = event.target.files?.[0]
  if (!file) return
  imageUploading[idx] = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'image')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    blocks.value[idx].body.url = public_url
  } catch {
    emit('error', t('admin.blocks.imageError'))
  } finally {
    imageUploading[idx] = false
    if (imageInputRefs.value[idx]) imageInputRefs.value[idx].value = ''
  }
}
</script>
