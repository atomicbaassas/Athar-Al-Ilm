<template>
  <!-- Pattern: Form -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="isEdit ? t('admin.lessonEditor.editTitle') : t('admin.lessonEditor.newTitle')">
      <template #meta>
        <p v-if="saved" class="mt-1 text-sm font-medium text-heading">{{ t('admin.common.saved') }}</p>
      </template>
      <template #actions>
        <span
          class="text-xs font-semibold px-2.5 py-1 rounded-full"
          :class="form.status === 'published' ? 'bg-navy text-on-navy' : 'bg-panel text-quiet'"
        >
          {{ form.status === 'published' ? t('admin.common.published') : t('admin.common.draft') }}
        </span>
        <RouterLink to="/admin" class="min-h-11 inline-flex items-center px-2 text-sm font-semibold text-body hover:text-heading transition-colors">
          {{ t('admin.common.cancel') }}
        </RouterLink>
        <button
          type="button"
          :disabled="saving || !!loadError"
          @click="onSave"
          class="athar-btn-primary"
        >
          {{ saving ? t('admin.common.saving') : saveLabel }}
        </button>
      </template>
    </AdminPageHeader>

    <!-- Skeleton -->
    <div v-if="loadingLesson" class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
      <div class="lg:col-span-2 space-y-4">
        <div class="bg-panel rounded-2xl h-48" />
        <div class="bg-panel rounded-2xl h-64" />
        <div class="bg-panel rounded-2xl h-40" />
      </div>
      <div class="bg-panel rounded-2xl h-64" />
    </div>

    <EmptyState
      v-else-if="loadError"
      :title="t('admin.lessonEditor.nothingToEdit')"
      :description="loadError"
    />

    <div v-else class="grid grid-cols-1 lg:grid-cols-3 gap-4">

      <!-- Left: metadata + block editor -->
      <div class="lg:col-span-2 space-y-4">

        <!-- Language tabs (Original | translations | generate) -->
        <div v-if="isEdit" class="bg-white border border-divider rounded-2xl p-3 shadow-sm">
          <div class="flex items-center gap-2 flex-wrap">
            <button type="button" @click="activeLang = ''"
              class="px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              :class="!activeLang ? 'bg-navy text-white' : 'text-quiet hover:bg-panel'">
              {{ t('admin.lessonEditor.original') }}
            </button>
            <button v-for="code in translatedCodes" :key="code" type="button" @click="activeLang = code"
              class="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors"
              :class="activeLang === code ? 'bg-navy text-white' : 'text-quiet hover:bg-panel'">
              {{ langName(code) }}
              <span v-if="translations[code]?.is_outdated"
                :class="activeLang === code ? 'text-warn' : 'text-warn'" :title="t('admin.lessonEditor.outdatedDot')">●</span>
              <span @click.stop="askDeleteTranslation(code)"
                class="opacity-50 hover:opacity-100" :title="t('admin.lessonEditor.deleteTranslation')">×</span>
            </button>

            <div class="flex-1" />

            <!-- Generate -->
            <template v-if="availableLangs.length">
              <select :aria-label="t('admin.lessonEditor.languageToAdd')" v-model="genLang"
                class="border border-divider rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40">
                <option value="">{{ t('admin.lessonEditor.addLanguage') }}</option>
                <option v-for="l in availableLangs" :key="l.code" :value="l.code">{{ l.name }}</option>
              </select>
              <button type="button" @click="generateTranslation" :disabled="generating || !genLang"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-navy hover:bg-navy/90 disabled:opacity-50 text-white transition-colors">
                <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M5 3v4M3 5h4M6 17v4m-2-2h4M13 3l2.5 6.5L22 12l-6.5 2.5L13 21l-2.5-6.5L4 12l6.5-2.5L13 3z"/></svg>
                {{ generating ? t('admin.lessonEditor.translating') : t('admin.lessonEditor.translate') }}
              </button>
            </template>
            <RouterLink v-else :to="{ name: 'admin-translations' }" class="text-xs text-navy hover:underline">
              {{ t('admin.lessonEditor.addLanguagesHint') }}
            </RouterLink>
          </div>

          <!-- Outdated / translation banner -->
          <div v-if="activeLang" class="mt-3 flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-xs"
            :class="translations[activeLang]?.is_outdated ? 'bg-warn-bg text-warn' : 'bg-panel text-heading'">
            <span v-if="translations[activeLang]?.is_outdated">
              {{ t('admin.lessonEditor.outdatedBanner') }}
            </span>
            <i18n-t v-else keypath="admin.lessonEditor.editingBanner" tag="span">
              <template #name><strong>{{ langName(activeLang) }}</strong></template>
            </i18n-t>
            <button type="button" @click="generateTranslationFor(activeLang)" :disabled="generating"
              class="shrink-0 font-semibold hover:underline disabled:opacity-50">
              {{ generating ? t('admin.lessonEditor.translating') : t('admin.lessonEditor.retranslate') }}
            </button>
          </div>
        </div>

        <!-- Metadata card -->
        <div class="athar-card space-y-3">
          <div>
            <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
            <input
              :aria-label="t('admin.common.title')" v-model="doc.title"
              type="text"
              required
              :dir="editDir"
              :placeholder="t('admin.lessonEditor.titlePlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              :class="{ 'border-danger/40': fieldErrors.title }"
              @input="onTitleInput"
              @blur="validateTitle"
            />
            <p v-if="fieldErrors.title" class="text-danger text-xs mt-1">{{ fieldErrors.title }}</p>
          </div>

          <div v-if="!activeLang">
            <label for="lesson-slug" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.lessonEditor.slug') }}</label>
            <div class="flex gap-2">
              <input id="lesson-slug"
                v-model="form.slug"
                type="text"
                dir="ltr"
                :placeholder="t('admin.lessonEditor.slugPlaceholder')"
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
                {{ t('admin.lessonEditor.regenerate') }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.lessonEditor.summary') }}</label>
            <textarea
              :aria-label="t('admin.lessonEditor.summary')" v-model="doc.summary"
              rows="2"
              :dir="editDir"
              :placeholder="t('admin.lessonEditor.summaryPlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
            />
          </div>
        </div>

        <!-- WYSIWYG Block Editor (shared component) -->
        <BlockEditor
          v-model="doc.content_blocks"
          :allow-structure="!activeLang"
          :dir="editDir"
          @error="apiError = $event"
        />

        <div v-if="apiError" class="bg-danger-bg border border-danger/40 text-danger px-4 py-3 rounded-xl text-sm">
          {{ apiError }}
        </div>
      </div>

      <!-- Right: sidebar -->
      <div class="lg:col-span-1 lg:sticky lg:top-24 space-y-4">
        <div class="athar-card space-y-3">

          <div>
            <label for="lesson-subject-slug" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.subject') }} <span class="text-danger">*</span></label>
            <select id="lesson-subject-slug"
              v-model="form.subject_slug"
              required
              :disabled="isEdit"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 bg-white disabled:bg-page disabled:text-quiet min-h-11"
            >
              <option value="" disabled>{{ t('admin.lessonEditor.selectSubject') }}</option>
              <optgroup v-for="track in tracks" :key="track.slug" :label="track.title">
                <option v-for="subj in subjectsByTrack[track.slug] || []" :key="subj.slug" :value="subj.slug">
                  {{ subj.title }}
                </option>
              </optgroup>
            </select>
          </div>

          <div class="flex gap-4">
            <div>
              <label for="lesson-order" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.lessonEditor.order') }}</label>
              <input id="lesson-order"
                v-model.number="form.order"
                type="number" min="0"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
            <div>
              <label for="lesson-estimated-minutes" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.lessonEditor.estimatedMinutes') }}</label>
              <input id="lesson-estimated-minutes"
                v-model.number="form.estimated_minutes"
                type="number" min="0"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
          </div>

          <div class="flex items-center justify-between py-1">
            <div>
              <p class="text-sm font-medium text-body">{{ t('admin.common.published') }}</p>
              <p class="text-xs text-quiet mt-0.5">{{ t('admin.lessonEditor.publishedHint') }}</p>
            </div>
            <button
              type="button"
              role="switch" :aria-checked="form.status === 'published'" :aria-label="t('admin.common.published')" @click="toggleStatus"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
              :class="form.status === 'published' ? 'bg-navy' : 'bg-field'"
            >
              <span
                class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="form.status === 'published' ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'"
              />
            </button>
          </div>

          <div class="pt-1 border-t border-divider space-y-1">
            <p class="text-xs text-quiet">{{ t('admin.lessonEditor.contentBlocks', form.content_blocks.length) }}</p>
            <p v-if="isEdit" class="text-xs text-quiet">
              <RouterLink
                :to="{ name: 'lesson', params: { lessonSlug: form.slug } }"
                target="_blank"
                class="text-navy hover:underline"
              >
                {{ t('admin.lessonEditor.previewLesson') }}
              </RouterLink>
            </p>
          </div>
        </div>

        <!-- SEO card -->
        <div class="athar-card space-y-3">
          <h3 class="text-sm font-semibold text-body flex items-center gap-1.5">
            <svg class="w-4 h-4 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path stroke-linecap="round" d="m21 21-4.35-4.35"/></svg>
            {{ t('admin.lessonEditor.seo') }}
          </h3>
          <p class="text-xs text-quiet -mt-1">{{ t('admin.lessonEditor.seoHint') }}</p>

          <div>
            <label for="lesson-meta-title" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.lessonEditor.metaTitle') }}</label>
            <input id="lesson-meta-title"
              v-model="form.meta_title"
              type="text"
              maxlength="70"
              :placeholder="form.title || t('admin.lessonEditor.metaTitleDefault')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
            />
            <p class="text-xs mt-1" :class="(form.meta_title?.length || 0) > 60 ? 'text-warn' : 'text-quiet'">
              {{ t('admin.lessonEditor.metaTitleCount', { n: form.meta_title?.length || 0 }) }}
            </p>
          </div>

          <div>
            <label for="lesson-meta-description" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.lessonEditor.metaDescription') }}</label>
            <textarea id="lesson-meta-description"
              v-model="form.meta_description"
              rows="3"
              maxlength="200"
              :placeholder="form.summary || t('admin.lessonEditor.metaDescriptionDefault')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
            />
            <p class="text-xs mt-1" :class="(form.meta_description?.length || 0) > 160 ? 'text-warn' : 'text-quiet'">
              {{ t('admin.lessonEditor.metaDescriptionCount', { n: form.meta_description?.length || 0 }) }}
            </p>
          </div>

          <div>
            <label for="lesson-og-image" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.lessonEditor.socialImage') }}</label>
            <input id="lesson-og-image"
              v-model="form.og_image"
              type="url"
              dir="ltr"
              :placeholder="t('admin.lessonEditor.socialImagePlaceholder')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
            />
          </div>
        </div>
      </div>

    </div>

    <!-- Delete translation modal -->
    <div v-if="deleteLangTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteLangTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.lessonEditor.deleteTitle') }}</h3>
        <i18n-t keypath="admin.lessonEditor.deleteBody" tag="p" class="text-sm text-quiet mb-5">
          <template #name><strong>{{ langName(deleteLangTarget) }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="deleteLangTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="deletingLang" @click="confirmDeleteTranslation" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deletingLang ? t('admin.common.deleting') : t('admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'
import { curriculumApi } from '@/api/curriculum'
import BlockEditor from '@/components/blocks/BlockEditor.vue'
import { BLOCK_DEFAULTS } from '@/components/blocks/blockKit'
import { useFieldErrors } from '@/composables/useFieldErrors'
import { useUnsavedChanges, numberOrUndefined } from '@/composables/useUnsavedChanges'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const isEdit = computed(() => !!route.params.slug)

const form = ref({
  subject_slug: route.query.subject || '',
  title: '',
  slug: '',
  summary: '',
  estimated_minutes: 10,
  order: 0,
  status: 'draft',
  content_blocks: [],
  meta_title: '',
  meta_description: '',
  og_image: '',
})

const tracks = ref([])
const subjectsByTrack = ref({})
const loadingLesson = ref(isEdit.value)
const loadError = ref('')
const storedSlug = ref(route.params.slug || '')
const saving = ref(false)
const saved = ref(false)
const apiError = ref('')
const { errors: fieldErrors, required, onInput, clearAll } = useFieldErrors()
let slugWasEdited = false

// ── Translations ─────────────────────────────────────────────────────────
const activeLang = ref('')            // '' = original; otherwise a language code
const translations = reactive({})     // code -> { title, summary, meta_*, content_blocks, is_outdated, ... }
const availableLangs = ref([])        // enabled languages from admin settings
const genLang = ref('')               // selected language in the "Add language" dropdown
const generating = ref(false)
const deleteLangTarget = ref(null)
const deletingLang = ref(false)

// Dirty keys: 'form' is the original lesson, 'tr:<code>' each translation.
const { isDirty, markClean } = useUnsavedChanges(() => {
  const sources = { form: form.value }
  for (const [code, tr] of Object.entries(translations)) sources[`tr:${code}`] = tr
  return sources
})

// The document currently being edited: the original form, or a translation.
const doc = computed(() =>
  (activeLang.value && translations[activeLang.value]) ? translations[activeLang.value] : form.value
)
const translatedCodes = computed(() => Object.keys(translations))
const editDir = computed(() => (activeLang.value && langRtl(activeLang.value)) ? 'rtl' : 'ltr')
const saveLabel = computed(() =>
  activeLang.value
    ? t('admin.lessonEditor.saveLang', { name: langName(activeLang.value) })
    : (isEdit.value ? t('admin.lessonEditor.saveChanges') : t('admin.lessonEditor.createLesson'))
)

function validateTitle() {
  required('title', doc.value.title, t('admin.lessonEditor.titleRequired'))
}
function validateSlug() {
  if (activeLang.value) return
  required('slug', form.value.slug, t('admin.lessonEditor.slugRequired'))
}
function onTitleInput() {
  onInput('title')
  autofillSlug()
}
function onSlugInput() {
  slugWasEdited = true
  onInput('slug')
}

function langName(code) {
  return availableLangs.value.find(l => l.code === code)?.name || code
}
function langRtl(code) {
  return !!availableLangs.value.find(l => l.code === code)?.rtl
}

function normalizeTranslation(raw) {
  return {
    title: raw.title || '',
    summary: raw.summary || '',
    meta_title: raw.meta_title || '',
    meta_description: raw.meta_description || '',
    content_blocks: (raw.content_blocks || []).map(b => ({
      type: b.type,
      body: { ...BLOCK_DEFAULTS[b.type], ...b.body },
    })),
    is_outdated: !!raw.is_outdated,
    translated_at: raw.translated_at || '',
    model: raw.model || '',
    edited: !!raw.edited,
  }
}

async function generateTranslation() {
  if (genLang.value) await generateTranslationFor(genLang.value)
}

async function generateTranslationFor(code) {
  if (!isEdit.value) { apiError.value = t('admin.lessonEditor.createFirst'); return }
  // Gemini translates the saved lesson, so unsaved edits (including publish
  // status) must be saved explicitly first.
  if (isDirty('form')) { apiError.value = t('admin.lessonEditor.saveFirst'); return }
  const existing = translations[code]
  if ((existing?.edited || isDirty(`tr:${code}`)) && !window.confirm(
    t('admin.lessonEditor.confirmRetranslate', { name: langName(code) })
  )) return
  apiError.value = ''
  generating.value = true
  try {
    const res = await adminApi.generateTranslation(storedSlug.value, code)
    translations[code] = normalizeTranslation(res.translation)
    markClean(`tr:${code}`)
    activeLang.value = code
    genLang.value = ''
  } catch (e) {
    apiError.value = e.response?.data?.detail
      || t('admin.lessonEditor.translateError')
  } finally {
    generating.value = false
  }
}

async function saveTranslation() {
  const code = activeLang.value
  const tr = translations[code]
  if (!tr) return
  apiError.value = ''
  saved.value = false
  saving.value = true
  try {
    const res = await adminApi.saveTranslation(storedSlug.value, code, {
      title: tr.title,
      summary: tr.summary,
      meta_title: tr.meta_title,
      meta_description: tr.meta_description,
      content_blocks: tr.content_blocks.map((b, i) => ({ type: b.type, order: i, body: b.body })),
      edited: true,
    })
    translations[code] = normalizeTranslation(res.translation)
    markClean(`tr:${code}`)
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
  } catch {
    apiError.value = t('admin.lessonEditor.saveTranslationError')
  } finally {
    saving.value = false
  }
}

function onSave() {
  return activeLang.value ? saveTranslation() : save()
}

function askDeleteTranslation(code) {
  deleteLangTarget.value = code
}

async function confirmDeleteTranslation() {
  const code = deleteLangTarget.value
  deletingLang.value = true
  try {
    await adminApi.deleteTranslation(storedSlug.value, code)
    delete translations[code]
    if (activeLang.value === code) activeLang.value = ''
    deleteLangTarget.value = null
  } catch {
    apiError.value = t('admin.lessonEditor.deleteTranslationError')
  } finally {
    deletingLang.value = false
  }
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function autofillSlug() {
  if (activeLang.value) return  // slug belongs to the original only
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
  router.replace({ name: 'admin-lesson-edit', params: { slug: next } })
}

function toggleStatus() {
  form.value.status = form.value.status === 'published' ? 'draft' : 'published'
}

function buildOriginalPayload() {
  return {
    subject_slug: form.value.subject_slug,
    title: form.value.title,
    slug: form.value.slug,
    summary: form.value.summary,
    estimated_minutes: numberOrUndefined(form.value.estimated_minutes),
    order: numberOrUndefined(form.value.order),
    status: form.value.status,
    meta_title: form.value.meta_title,
    meta_description: form.value.meta_description,
    og_image: form.value.og_image,
    content_blocks: form.value.content_blocks.map((b, i) => ({
      type: b.type,
      order: i,
      body: b.body,
    })),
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
    const payload = buildOriginalPayload()
    if (isEdit.value) {
      await adminApi.updateLesson(storedSlug.value, payload)
      markClean('form')
      adoptSlug(form.value.slug)
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
    } else {
      const created = await adminApi.createLesson(payload)
      slugWasEdited = true
      markClean('form')
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
      // Go to the edit page so the user stays on the editor (now editable)
      adoptSlug(created?.slug)
    }
  } catch (e) {
    const data = e.response?.data
    apiError.value = typeof data === 'object'
      ? Object.values(data).flat().join(' ')
      : t('admin.lessonEditor.saveLessonError')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    tracks.value = await adminApi.listTracks()
    await Promise.all(
      tracks.value.map(async (track) => {
        subjectsByTrack.value[track.slug] = await adminApi.listSubjects(track.slug).catch(() => [])
      })
    )
  } catch { /* subject picker stays partial; the lesson still loads below */ }

  try { availableLangs.value = await curriculumApi.getLanguages() } catch { /* none configured */ }

  if (!isEdit.value) return
  try {
    const data = await adminApi.getLesson(storedSlug.value)
    form.value = {
      subject_slug: data.subject_slug,
      title: data.title,
      slug: data.slug,
      summary: data.summary || '',
      estimated_minutes: data.estimated_minutes || 10,
      order: data.order ?? 0,
      status: data.status,
      meta_title: data.meta_title || '',
      meta_description: data.meta_description || '',
      og_image: data.og_image || '',
      content_blocks: (data.content_blocks || []).map(b => ({
        type: b.type,
        body: { ...BLOCK_DEFAULTS[b.type], ...b.body },
      })),
    }
    slugWasEdited = true

    // Load any existing translations into the per-language editors.
    Object.entries(data.translations || {}).forEach(([code, tr]) => {
      translations[code] = normalizeTranslation(tr)
    })
    markClean()
  } catch (e) {
    loadError.value = e.response?.status === 404
      ? t('admin.lessonEditor.notFound')
      : t('admin.lessonEditor.loadError')
  } finally {
    loadingLesson.value = false
  }
})
</script>
