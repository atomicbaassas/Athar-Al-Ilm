<template>
  <!-- Pattern: Form -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="isEdit ? t('admin.bookEditor.editBook') : t('admin.bookEditor.newBook')">
      <template #meta>
        <p v-if="saved" class="mt-1 text-sm font-medium text-heading">{{ t('admin.common.saved') }}</p>
      </template>
      <template #actions>
        <button
          type="button"
          :aria-pressed="form.is_published"
          @click="form.is_published = !form.is_published"
          class="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-body"
        >
          {{ form.is_published ? t('admin.common.published') : t('admin.common.draft') }}
          <span
            class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
            :class="form.is_published ? 'bg-navy' : 'bg-field'"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="form.is_published ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'"
            />
          </span>
        </button>
        <RouterLink :to="{ name: 'admin-library' }" class="min-h-11 inline-flex items-center px-2 text-sm font-semibold text-body hover:text-heading transition-colors">
          {{ t('admin.common.cancel') }}
        </RouterLink>
        <button
          type="button"
          :disabled="saving || !!loadError"
          @click="save"
          class="athar-btn-primary"
        >
          {{ saving ? t('admin.common.saving') : (isEdit ? t('admin.bookEditor.saveChanges') : t('admin.bookEditor.addBook')) }}
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="loadingBook" class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
      <div class="lg:col-span-2 bg-panel rounded-2xl h-96" />
      <div class="bg-panel rounded-2xl h-80" />
    </div>

    <EmptyState
      v-else-if="loadError"
      :title="t('admin.bookEditor.nothing')"
      :description="loadError"
    />

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-4">

      <!-- Left: book details -->
      <div class="lg:col-span-2 athar-card space-y-3">

        <div v-if="apiError" class="bg-danger-bg border border-danger/40 text-danger px-4 py-3 rounded-xl text-sm">
          {{ apiError }}
        </div>

        <div>
          <label for="book-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
          <input id="book-title"
            v-model="form.title"
            type="text"
            required
            :placeholder="t('admin.bookEditor.titlePlaceholder')"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
            :class="{ 'border-danger/40': fieldErrors.title }"
            @input="onTitleInput"
            @blur="validateTitle"
          />
          <p v-if="fieldErrors.title" class="text-danger text-xs mt-1">{{ fieldErrors.title }}</p>
        </div>

        <div>
          <label for="book-slug" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.slug') }} <span class="text-danger">*</span></label>
          <div class="flex gap-2">
            <input id="book-slug"
              v-model="form.slug"
              type="text"
              required
              :placeholder="t('admin.bookEditor.slugPlaceholder')"
              dir="ltr"
              class="flex-1 border border-divider rounded-xl px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              :class="{ 'border-danger/40': fieldErrors.slug }"
              @input="onSlugInput"
              @blur="validateSlug"
            />
            <button
              type="button"
              @click="regenerateSlug"
              class="px-3 py-2.5 text-xs text-quiet border border-divider rounded-xl hover:border-navy/40 hover:text-navy transition-colors"
            >
              {{ t('admin.bookEditor.regenerate') }}
            </button>
          </div>
        </div>

        <div>
          <label for="book-author" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.author') }}</label>
          <input id="book-author"
            v-model="form.author"
            type="text"
            :placeholder="t('admin.bookEditor.authorPlaceholder')"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
          />
        </div>

        <div>
          <label for="book-description" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
          <textarea id="book-description"
            v-model="form.description"
            rows="4"
            :placeholder="t('admin.bookEditor.descriptionPlaceholder')"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="book-category" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.category') }}</label>
            <input id="book-category"
              v-model="form.category"
              list="category-options"
              type="text"
              :placeholder="t('admin.bookEditor.categoryPlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
            />
            <datalist id="category-options">
              <option v-for="c in CATEGORIES" :key="c" :value="c" />
            </datalist>
          </div>

          <div>
            <label for="book-language" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.language') }}</label>
            <select id="book-language"
              v-model="form.language"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 bg-white min-h-11"
            >
              <option value="en">{{ t('admin.bookEditor.lang.en') }}</option>
              <option value="ar">{{ t('admin.bookEditor.lang.ar') }}</option>
              <option value="ur">{{ t('admin.bookEditor.lang.ur') }}</option>
              <option value="fr">{{ t('admin.bookEditor.lang.fr') }}</option>
              <option value="id">{{ t('admin.bookEditor.lang.id') }}</option>
              <option value="other">{{ t('admin.bookEditor.lang.other') }}</option>
            </select>
          </div>
        </div>

        <div>
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.tags') }}</label>
          <input
            :aria-label="t('admin.bookEditor.tags')" v-model="tagsInput"
            type="text"
            :placeholder="t('admin.bookEditor.tagsPlaceholder')"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
          />
          <p class="text-xs text-quiet mt-1">{{ t('admin.bookEditor.tagsHint') }}</p>
        </div>

        <!-- Multi-volume books -->
        <div class="pt-2 border-t border-divider">
          <div class="flex items-start justify-between gap-4 mb-1">
            <div>
              <label class="block text-sm font-medium text-body">{{ t('admin.bookEditor.multiVolume') }}</label>
              <p class="text-xs text-quiet mt-0.5">{{ t('admin.bookEditor.multiVolumeHint') }}</p>
            </div>
            <button
              type="button"
              role="switch" :aria-checked="multiVolume" :aria-label="t('admin.bookEditor.multiVolume')" @click="toggleMultiVolume"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0 mt-1"
              :class="multiVolume ? 'bg-navy' : 'bg-field'"
            >
              <span
                class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="multiVolume ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'"
              />
            </button>
          </div>

          <div v-if="multiVolume" class="space-y-3 mt-4">
            <div
              v-for="(vol, i) in form.volumes"
              :key="i"
              class="border border-divider rounded-xl p-4 space-y-3 bg-page"
            >
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wider text-quiet">{{ t('admin.bookEditor.volume', { n: i + 1 }) }}</span>
                <button
                  type="button"
                  @click="removeVolume(i)"
                  class="text-xs text-danger hover:underline"
                >
                  {{ t('admin.common.remove') }}
                </button>
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div>
                  <label class="block text-xs font-medium text-body mb-1">{{ t('admin.bookEditor.number') }}</label>
                  <input
                    :aria-label="t('admin.bookEditor.volumeNumber')" v-model.number="vol.number"
                    type="number" min="1"
                    class="w-full border border-divider rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
                  />
                </div>
                <div class="col-span-2">
                  <label class="block text-xs font-medium text-body mb-1">{{ t('admin.common.title') }}</label>
                  <input
                    :aria-label="t('admin.bookEditor.volumeTitle')" v-model="vol.title"
                    type="text"
                    :placeholder="t('admin.bookEditor.volumeTitlePlaceholder')"
                    class="w-full border border-divider rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
                  />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-medium text-body mb-1">{{ t('admin.bookEditor.pages') }}</label>
                  <input
                    :aria-label="t('admin.bookEditor.volumePages')" v-model.number="vol.page_count"
                    type="number" min="0"
                    class="w-full border border-divider rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
                  />
                </div>
                <div>
                  <label class="block text-xs font-medium text-body mb-1">{{ t('admin.bookEditor.sizeMb') }}</label>
                  <input
                    :aria-label="t('admin.bookEditor.volumeSize')" v-model.number="vol.file_size_mb"
                    type="number" min="0" step="0.1"
                    class="w-full border border-divider rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
                  />
                </div>
              </div>

              <!-- Volume PDF upload -->
              <div class="border border-dashed border-divider rounded-lg p-3 space-y-2 bg-white">
                <p v-if="vol.pdf_key" class="text-xs text-quiet truncate">{{ fileBasename(vol.pdf_key) }}</p>
                <p v-if="volUploading[i]" class="text-xs text-navy animate-pulse">{{ t('admin.bookEditor.uploading') }}</p>
                <p v-if="volUploaded[i]" class="text-xs text-heading flex items-center gap-1">
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                  </svg>
                  {{ t('admin.bookEditor.uploaded') }}
                </p>
                <input
                  :ref="el => (volInputs[i] = el)"
                  type="file" accept="application/pdf" class="hidden"
                  @change="handleVolumeUpload(i, $event)"
                />
                <button
                  type="button"
                  @click="volInputs[i]?.click()"
                  :disabled="volUploading[i]"
                  class="text-xs text-quiet border border-divider px-3 py-1.5 rounded-lg hover:border-navy/40 hover:text-navy disabled:opacity-50 transition-colors"
                >
                  {{ vol.pdf_key ? t('admin.bookEditor.replacePdf') : t('admin.bookEditor.uploadPdf') }}
                </button>
              </div>
            </div>

            <button
              type="button"
              @click="addVolume"
              class="w-full border border-dashed border-field rounded-xl py-2.5 text-sm font-medium text-quiet hover:border-navy/40 hover:text-navy transition-colors min-h-11"
            >
              {{ t('admin.bookEditor.addVolume') }}
            </button>
          </div>
        </div>

      </div>

      <!-- Right: publish + files -->
      <div class="lg:col-span-1 lg:sticky lg:top-24 space-y-4">
        <div class="athar-card space-y-3">

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label for="book-order" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.order') }}</label>
              <input id="book-order"
                v-model.number="form.order"
                type="number" min="0"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
            <div>
              <label for="book-file-size-mb" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.sizeMb') }}</label>
              <input id="book-file-size-mb"
                v-model.number="form.file_size_mb"
                type="number" min="0" step="0.1"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
          </div>

          <div>
            <label for="book-page-count" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.bookEditor.pages') }}</label>
            <input id="book-page-count"
              v-model.number="form.page_count"
              type="number" min="0"
              class="w-32 border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
            />
          </div>

          <!-- Cover upload -->
          <div>
            <label class="block text-sm font-medium text-body mb-2">{{ t('admin.bookEditor.cover') }}</label>
            <div class="border border-dashed border-divider rounded-xl p-4 space-y-2">
              <p v-if="form.cover_key" class="text-xs text-quiet truncate">{{ fileBasename(form.cover_key) }}</p>
              <p v-if="uploading.cover" class="text-xs text-navy animate-pulse">{{ t('admin.bookEditor.uploading') }}</p>
              <p v-if="uploaded.cover" class="text-xs text-heading flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                {{ t('admin.bookEditor.uploaded') }}
              </p>
              <input ref="coverInput" type="file" accept="image/*" class="hidden" @change="handleUpload('cover', 'book_cover', $event)" />
              <button type="button" @click="coverInput.click()" :disabled="uploading.cover"
                class="text-xs text-quiet border border-divider px-3 py-1.5 rounded-lg hover:border-navy/40 hover:text-navy disabled:opacity-50 transition-colors">
                {{ t('admin.bookEditor.chooseFile') }}
              </button>
            </div>
          </div>

          <!-- PDF upload (single-volume books only) -->
          <div v-if="!multiVolume">
            <label class="block text-sm font-medium text-body mb-2">{{ t('admin.bookEditor.pdfFile') }}</label>
            <div class="border border-dashed border-divider rounded-xl p-4 space-y-2">
              <p v-if="form.pdf_key" class="text-xs text-quiet truncate">{{ fileBasename(form.pdf_key) }}</p>
              <p v-if="uploading.pdf" class="text-xs text-navy animate-pulse">{{ t('admin.bookEditor.uploading') }}</p>
              <p v-if="uploaded.pdf" class="text-xs text-heading flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                {{ t('admin.bookEditor.uploaded') }}
              </p>
              <input ref="pdfInput" type="file" accept="application/pdf" class="hidden" @change="handleUpload('pdf', 'book_pdf', $event)" />
              <button type="button" @click="pdfInput.click()" :disabled="uploading.pdf"
                class="text-xs text-quiet border border-divider px-3 py-1.5 rounded-lg hover:border-navy/40 hover:text-navy disabled:opacity-50 transition-colors">
                {{ t('admin.bookEditor.chooseFile') }}
              </button>
            </div>
          </div>

          <!-- Audio upload (optional) -->
          <div>
            <label class="block text-sm font-medium text-body mb-2">
              {{ t('admin.bookEditor.audioFile') }}
              <span class="text-quiet font-normal ms-1">{{ t('admin.bookEditor.optional') }}</span>
            </label>
            <div class="border border-dashed border-divider rounded-xl p-4 space-y-2">
              <p v-if="form.audio_key" class="text-xs text-quiet truncate">{{ fileBasename(form.audio_key) }}</p>
              <p v-if="uploading.audio" class="text-xs text-navy animate-pulse">{{ t('admin.bookEditor.uploading') }}</p>
              <p v-if="uploaded.audio" class="text-xs text-heading flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
                </svg>
                {{ t('admin.bookEditor.uploaded') }}
              </p>
              <input ref="audioInput" type="file" accept="audio/*" class="hidden" @change="handleUpload('audio', 'book_audio', $event)" />
              <button type="button" @click="audioInput.click()" :disabled="uploading.audio"
                class="text-xs text-quiet border border-divider px-3 py-1.5 rounded-lg hover:border-navy/40 hover:text-navy disabled:opacity-50 transition-colors">
                {{ t('admin.bookEditor.chooseFile') }}
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { useFieldErrors } from '@/composables/useFieldErrors'
import { useUnsavedChanges, numberOrUndefined, numberOrNull } from '@/composables/useUnsavedChanges'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.slug)

const CATEGORIES = ['Fiqh', 'Aqeedah', 'Seerah', 'Hadith', 'Quran', 'Arabic', 'Other']

const form = ref({
  title: '',
  slug: '',
  author: '',
  description: '',
  category: '',
  language: 'en',
  order: 0,
  file_size_mb: null,
  page_count: null,
  is_published: false,
  cover_key: '',
  pdf_key: '',
  audio_key: '',
  volumes: [],
})
const tagsInput = ref('')

const loadingBook = ref(false)
const loadError = ref('')
const storedSlug = ref(route.params.slug || '')
const saving = ref(false)
const saved = ref(false)
const apiError = ref('')
let slugWasEdited = false
const { errors: fieldErrors, required, onInput, clearAll } = useFieldErrors()
const { markClean } = useUnsavedChanges(() => ({
  form: form.value,
  tags: tagsInput.value,
  multiVolume: multiVolume.value,
}))

function validateTitle() {
  required('title', form.value.title, t('admin.bookEditor.errors.title'))
}
function validateSlug() {
  required('slug', form.value.slug, t('admin.bookEditor.errors.slug'))
}
function onTitleInput() {
  onInput('title')
  autofillSlug()
}
function onSlugInput() {
  slugWasEdited = true
  onInput('slug')
}

const uploading = reactive({ cover: false, pdf: false, audio: false })
const uploaded = reactive({ cover: false, pdf: false, audio: false })

const coverInput = ref(null)
const pdfInput = ref(null)
const audioInput = ref(null)

// ── Multi-volume ───────────────────────────────────────────────────────────
const multiVolume = ref(false)
const volInputs = {}                      // per-row <input type=file> element refs
const volUploading = reactive({})         // per-row upload-in-progress flags
const volUploaded = reactive({})          // per-row upload-done flags

function toggleMultiVolume() {
  multiVolume.value = !multiVolume.value
  if (multiVolume.value && form.value.volumes.length === 0) addVolume()
}

function addVolume() {
  form.value.volumes.push({
    number: form.value.volumes.length + 1,
    title: '',
    pdf_key: '',
    page_count: null,
    file_size_mb: null,
  })
}

function removeVolume(index) {
  form.value.volumes.splice(index, 1)
  // Transient upload flags are index-keyed; reset them after a reorder.
  Object.keys(volUploading).forEach(k => delete volUploading[k])
  Object.keys(volUploaded).forEach(k => delete volUploaded[k])
}

async function handleVolumeUpload(index, event) {
  const file = event.target.files?.[0]
  if (!file) return
  volUploading[index] = true
  volUploaded[index] = false
  try {
    const { upload_url, key } = await adminApi.getUploadUrl(file.name, file.type, 'book_pdf')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    form.value.volumes[index].pdf_key = key
    form.value.volumes[index].file_size_mb = Math.round((file.size / (1024 * 1024)) * 10) / 10
    volUploaded[index] = true
  } catch {
    apiError.value = t('admin.bookEditor.errors.volume', { n: index + 1 })
  } finally {
    volUploading[index] = false
  }
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function autofillSlug() {
  if (!slugWasEdited) form.value.slug = slugify(form.value.title)
}

function regenerateSlug() {
  form.value.slug = slugify(form.value.title)
  slugWasEdited = false
}

function adoptSlug(newSlug) {
  const next = (newSlug || '').trim()
  if (!next || next === storedSlug.value) return
  storedSlug.value = next
  router.replace({ name: 'admin-book-edit', params: { slug: next } })
}

function fileBasename(key) {
  if (!key) return ''
  return key.split('/').pop()
}

async function handleUpload(field, folder, event) {
  const file = event.target.files?.[0]
  if (!file) return
  uploading[field] = true
  uploaded[field] = false
  try {
    const { upload_url, key } = await adminApi.getUploadUrl(file.name, file.type, folder)
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`)
    form.value[`${field}_key`] = key
    uploaded[field] = true
  } catch {
    apiError.value = t(`admin.bookEditor.errors.${field}`)
  } finally {
    uploading[field] = false
  }
}

async function save() {
  if (loadError.value) return
  apiError.value = ''
  clearAll()
  validateTitle()
  validateSlug()
  if (fieldErrors.title || fieldErrors.slug) return
  saved.value = false
  saving.value = true
  try {
    const payload = {
      ...form.value,
      order: numberOrUndefined(form.value.order),
      file_size_mb: numberOrNull(form.value.file_size_mb),
      page_count: numberOrNull(form.value.page_count),
      tags: tagsInput.value.split(',').map(t => t.trim()).filter(Boolean),
      // Only persist volumes that actually have a PDF; clear them when the
      // multi-volume toggle is off so single-PDF books fall back to pdf_key.
      volumes: multiVolume.value
        ? form.value.volumes
            .filter(v => v.pdf_key)
            .map((v, i) => ({
              number: v.number || i + 1,
              title: (v.title || '').trim(),
              pdf_key: v.pdf_key,
              page_count: v.page_count || 0,
              file_size_mb: v.file_size_mb || 0,
            }))
        : [],
    }
    if (isEdit.value) {
      await adminApi.updateBook(storedSlug.value, payload)
      markClean()
      adoptSlug(form.value.slug)
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
    } else {
      const created = await adminApi.createBook(payload)
      slugWasEdited = true
      markClean()
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
      adoptSlug(created?.slug)
    }
  } catch (e) {
    const data = e.response?.data
    apiError.value = typeof data === 'object'
      ? Object.values(data).flat().join(' ')
      : t('admin.bookEditor.errors.save')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!isEdit.value) return
  loadingBook.value = true
  try {
    const data = await adminApi.getBook(storedSlug.value)
    form.value = {
      title: data.title,
      slug: data.slug,
      author: data.author || '',
      description: data.description || '',
      category: data.category || '',
      language: data.language || 'en',
      order: data.order ?? 0,
      file_size_mb: data.file_size_mb ?? null,
      page_count: data.page_count ?? null,
      is_published: data.is_published,
      cover_key: data.cover_key || '',
      pdf_key: data.pdf_key || '',
      audio_key: data.audio_key || '',
      volumes: (data.volumes || []).map(v => ({
        number: v.number,
        title: v.title || '',
        pdf_key: v.pdf_key || '',
        page_count: v.page_count ?? null,
        file_size_mb: v.file_size_mb ?? null,
      })),
    }
    multiVolume.value = (data.volumes?.length || 0) > 0
    tagsInput.value = (data.tags || []).join(', ')
    slugWasEdited = true
    markClean()
  } catch (e) {
    loadError.value = e.response?.status === 404
      ? t('admin.bookEditor.errors.notFound')
      : t('admin.bookEditor.errors.load')
  } finally {
    loadingBook.value = false
  }
})
</script>
