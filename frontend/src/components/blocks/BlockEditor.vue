<template>
  <div>
    <div class="flex items-center justify-between mb-3">
      <h2 class="text-sm font-semibold text-body">{{ t('admin.blocks.content') }}</h2>
      <span class="text-xs text-quiet">{{ t('admin.blocks.count', blocks.length) }}</span>
    </div>

    <!-- Block list -->
    <div class="space-y-3">
      <div v-if="blocks.length === 0" class="text-center text-quiet text-sm py-10 border-2 border-dashed border-divider rounded-2xl">
        {{ t('admin.blocks.empty') }}
      </div>

      <div
        v-for="(block, idx) in blocks"
        :key="idx"
        class="border rounded-2xl overflow-hidden shadow-sm border-divider"
      >
        <!-- Block header -->
        <div class="flex items-center gap-3 px-4 py-2.5 border-b border-divider bg-page">
          <span class="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-panel text-heading">
            {{ typeLabel(block.type) }}
          </span>
          <span class="text-xs text-quiet">#{{ idx + 1 }}</span>
          <div class="flex-1" />
          <div v-if="allowStructure" class="flex items-center gap-1">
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
          <div class="bg-white px-5 py-4 space-y-2">
            <textarea :aria-label="t('admin.blocks.text')" v-model="block.body.text" :placeholder="t('admin.blocks.paragraphPlaceholder')" rows="5" :dir="dir"
              class="w-full text-body leading-relaxed text-[1.05rem] resize-y bg-transparent border-0 focus:outline-none focus:ring-0 placeholder:text-quiet" />
            <div class="flex items-center gap-2 text-xs pt-2 border-t border-divider">
              <span class="text-quiet">{{ t('admin.blocks.sourceLabel') }}</span>
              <input :aria-label="t('admin.blocks.source')" v-model="block.body.source" :placeholder="t('admin.blocks.sourcePlaceholder')"
                class="flex-1 text-quiet bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet" />
            </div>
          </div>
        </template>

        <!-- VERSE -->
        <template v-else-if="block.type === 'verse'">
          <div class="bg-panel border-s-4 border-heading px-6 py-5 space-y-3">
            <textarea :aria-label="t('admin.blocks.arabicText')" v-model="block.body.arabic" rows="3" dir="rtl" placeholder="أدخل الآية الكريمة بالتشكيل…"
              class="w-full text-2xl text-start arabic-text text-heading leading-loose bg-transparent border-0 border-b border-divider focus:outline-none focus:border-heading resize-none pb-2 placeholder:text-quiet" />
            <textarea :aria-label="t('admin.blocks.translation')" v-model="block.body.translation" rows="2" :dir="dir" :placeholder="t('admin.blocks.translationPlaceholder')"
              class="w-full text-body italic text-sm bg-transparent border-0 border-b border-divider focus:outline-none focus:border-heading resize-none pb-2 placeholder:text-quiet" />
            <div class="flex items-center gap-2 text-xs text-heading font-medium flex-wrap">
              <span class="text-heading">{{ t('admin.blocks.surah') }}</span>
              <input v-model="block.body.surah" :aria-label="t('admin.blocks.surahName')" :placeholder="t('admin.blocks.namePlaceholder')"
                class="flex-1 min-w-[6rem] bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus text-heading placeholder:text-quiet font-medium" />
              <span class="text-heading mx-1">·</span>
              <span class="text-heading">{{ t('admin.blocks.ayah') }}</span>
              <input v-model.number="block.body.ayah" :aria-label="t('admin.blocks.ayahNumber')" type="number" placeholder="0"
                class="w-16 text-end bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus text-heading placeholder:text-quiet" />
            </div>
          </div>
        </template>

        <!-- HADITH -->
        <template v-else-if="block.type === 'hadith'">
          <div class="bg-warn-bg border-s-4 border-warn/40 px-6 py-5 space-y-3">
            <textarea :aria-label="t('admin.blocks.text')" v-model="block.body.text" rows="4" :dir="dir" :placeholder="t('admin.blocks.hadithPlaceholder')"
              class="w-full text-body italic leading-relaxed bg-transparent border-0 border-b border-warn/40 focus:outline-none focus:border-warn/40 resize-y pb-2 placeholder:text-quiet" />
            <div class="flex items-center gap-2 text-xs">
              <span class="text-highlight font-medium">—</span>
              <input :aria-label="t('admin.blocks.source')" v-model="block.body.source" :placeholder="t('admin.blocks.hadithSourcePlaceholder')"
                class="flex-1 text-warn font-medium bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet" />
            </div>
            <div class="flex items-center gap-2 text-xs">
              <span class="text-highlight">{{ t('admin.blocks.narratedBy') }}</span>
              <input :aria-label="t('admin.blocks.narrator')" v-model="block.body.narrator" :placeholder="t('admin.blocks.narratorPlaceholder')"
                class="flex-1 text-warn bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus placeholder:text-quiet" />
            </div>
          </div>
        </template>

        <!-- IMAGE -->
        <template v-else-if="block.type === 'image'">
          <div class="bg-white p-4 space-y-3">
            <div v-if="block.body.url" class="rounded-xl overflow-hidden border border-divider">
              <img :src="block.body.url" :alt="block.body.caption || ''" class="w-full object-cover max-h-72" />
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
            <input :aria-label="t('admin.blocks.caption')" v-model="block.body.caption" :placeholder="t('admin.blocks.captionPlaceholder')"
              class="w-full text-xs text-center text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
          </div>
        </template>

        <!-- VIDEO -->
        <template v-else-if="block.type === 'video'">
          <div class="bg-white p-4 space-y-3">
            <div v-if="youtubeId(block.body.url)" class="rounded-xl overflow-hidden bg-footer aspect-video">
              <iframe :src="`https://www.youtube.com/embed/${youtubeId(block.body.url)}`" class="w-full h-full" frameborder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen />
            </div>
            <div v-else-if="block.body.url" class="rounded-xl overflow-hidden bg-footer">
              <video controls class="w-full aspect-video"><source :src="block.body.url" /></video>
            </div>
            <div v-else class="rounded-xl border-2 border-dashed border-divider bg-page h-36 flex flex-col items-center justify-center gap-2 text-quiet text-sm">
              <svg class="w-8 h-8 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 10l4.553-2.276A1 1 0 0121 8.723v6.554a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
              <span>{{ t('admin.blocks.videoEmpty') }}</span>
            </div>
            <input :aria-label="t('admin.blocks.url')" v-model="block.body.url" type="url" dir="ltr" :placeholder="t('admin.blocks.videoUrlPlaceholder')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40" />
            <input :aria-label="t('admin.blocks.caption')" v-model="block.body.caption" :placeholder="t('admin.blocks.captionPlaceholder')"
              class="w-full text-xs text-center text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
          </div>
        </template>

        <!-- AUDIO -->
        <template v-else-if="block.type === 'audio'">
          <div class="bg-white p-4 space-y-3">
            <audio v-if="block.body.url" controls preload="metadata" class="w-full">
              <source :src="block.body.url" />
            </audio>
            <div v-else class="rounded-xl border-2 border-dashed border-divider bg-panel h-24 flex items-center justify-center text-heading text-sm">
              {{ t('admin.blocks.audioEmpty') }}
            </div>
            <div class="flex gap-2">
              <input :aria-label="t('admin.blocks.url')" v-model="block.body.url" type="url" dir="ltr" :placeholder="t('admin.blocks.audioUrlPlaceholder')"
                class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40" />
              <button type="button" @click="audioInputRefs[idx]?.click()" :disabled="audioUploading[idx]"
                class="shrink-0 px-3 py-2 text-xs font-medium border border-navy/30 text-navy rounded-xl hover:bg-navy/5 disabled:opacity-60 transition-colors">
                {{ audioUploading[idx] ? t('admin.blocks.uploading') : t('admin.blocks.upload') }}
              </button>
              <input :ref="el => audioInputRefs[idx] = el" type="file" accept="audio/mpeg,audio/ogg,audio/opus,audio/wav,audio/mp4" class="hidden" @change="handleAudioUpload(idx, $event)" />
            </div>
            <input :aria-label="t('admin.blocks.speaker')" v-model="block.body.speaker" :placeholder="t('admin.blocks.speakerPlaceholder')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40" />
            <input :aria-label="t('admin.blocks.caption')" v-model="block.body.caption" :placeholder="t('admin.blocks.captionPlaceholder')"
              class="w-full text-xs text-center text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
            <input :aria-label="t('admin.blocks.source')" v-model="block.body.source" :placeholder="t('admin.blocks.attributionPlaceholder')"
              class="w-full text-xs text-center text-quiet border-0 border-b border-dashed border-divider pb-1 focus:outline-none focus:border-field bg-transparent placeholder:text-quiet" />
          </div>
        </template>

        <!-- QUIZ -->
        <template v-else-if="block.type === 'quiz'">
          <div class="bg-page px-5 py-4 border-b border-divider">
            <p class="text-xs font-semibold text-quiet uppercase tracking-wide mb-2">{{ t('admin.blocks.quickCheck') }}</p>
            <input :aria-label="t('admin.blocks.question')" v-model="block.body.question" :dir="dir" :placeholder="t('admin.blocks.questionPlaceholder')"
              class="w-full font-medium text-heading bg-transparent border-0 focus:outline-none focus:rounded-sm focus:ring-1 focus:ring-focus text-base placeholder:text-quiet" />
          </div>
          <div class="bg-white px-4 py-4 space-y-2">
            <div v-for="(opt, oi) in (block.body.options || ['', '', '', ''])" :key="oi" class="flex items-center gap-2.5">
              <input type="radio" :name="`quiz-correct-${idx}`" :value="oi" v-model="block.body.correct" class="accent-navy shrink-0" :title="t('admin.blocks.markCorrect')" />
              <input :value="opt" @input="setOption(block, oi, $event.target.value)" :aria-label="t('admin.blocks.option', { letter: ['A', 'B', 'C', 'D'][oi] })" :placeholder="t('admin.blocks.option', { letter: ['A', 'B', 'C', 'D'][oi] })"
                class="flex-1 px-3 py-2.5 rounded-xl border text-sm transition-all focus:outline-none focus:ring-1"
                :class="block.body.correct === oi ? 'border-heading bg-navy text-on-navy focus:ring-focus' : 'border-divider text-body hover:border-field focus:ring-navy/30 placeholder:text-quiet'" />
            </div>
            <p class="text-xs text-quiet mt-1 ms-6">{{ t('admin.blocks.radioHint') }}</p>
          </div>
          <div class="bg-white px-4 pb-4">
            <textarea :aria-label="t('admin.blocks.explanation')" v-model="block.body.explanation" rows="2" :dir="dir" :placeholder="t('admin.blocks.explanationPlaceholder')"
              class="w-full text-sm text-heading bg-panel border border-divider rounded-xl px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-focus placeholder:text-quiet" />
          </div>
        </template>

      </div>
    </div>

    <!-- Add block pills -->
    <div v-if="allowStructure" class="flex flex-wrap gap-2 pt-2">
      <button v-for="type in BLOCK_TYPES" :key="type.value" type="button" @click="addBlock(type.value)"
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
import { adminApi } from '@/api/admin'
import {
  BLOCK_TYPES, BLOCK_DEFAULTS, youtubeId,
} from './blockKit'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  allowStructure: { type: Boolean, default: true },  // false = lock block add/remove/reorder
  dir: { type: String, default: 'ltr' },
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
const blocks = computed(() => props.modelValue)

const imageUploading = reactive({})
const imageInputRefs = ref([])
const audioUploading = reactive({})
const audioInputRefs = ref([])

function addBlock(type) {
  blocks.value.push({ type, body: { ...BLOCK_DEFAULTS[type] } })
  emit('update:modelValue', blocks.value)
}

function removeBlock(idx) {
  blocks.value.splice(idx, 1)
  emit('update:modelValue', blocks.value)
}

function moveBlock(idx, dir) {
  const target = idx + dir
  if (target < 0 || target >= blocks.value.length) return
  const tmp = blocks.value[idx]
  blocks.value[idx] = blocks.value[target]
  blocks.value[target] = tmp
  emit('update:modelValue', blocks.value)
}

function setOption(block, oi, val) {
  if (!block.body.options) block.body.options = ['', '', '', '']
  block.body.options[oi] = val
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

async function handleAudioUpload(idx, event) {
  const file = event.target.files?.[0]
  if (!file) return
  audioUploading[idx] = true
  try {
    const contentType = file.type || 'audio/mpeg'
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, contentType, 'audio')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': contentType } })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    blocks.value[idx].body.url = public_url
  } catch {
    emit('error', t('admin.blocks.audioError'))
  } finally {
    audioUploading[idx] = false
    if (audioInputRefs.value[idx]) audioInputRefs.value[idx].value = ''
  }
}
</script>
