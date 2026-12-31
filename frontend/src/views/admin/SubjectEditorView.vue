<template>
  <!-- Pattern: Form -->
  <AppDialog size="xl" :title="t(isEdit ? 'admin.subjectEditor.editSubject' : 'admin.subjectEditor.newSubject')" :close-label="t('admin.common.close')" @close="emit('close')">
    <div v-if="loadingSubject" class="grid grid-cols-1 gap-4 animate-pulse lg:grid-cols-3" aria-hidden="true">
      <div class="h-64 rounded-[14px] bg-panel lg:col-span-2" />
      <div class="h-48 rounded-[14px] bg-panel" />
    </div>

    <EmptyState
      v-else-if="loadError"
      :title="t('admin.subjectEditor.nothingToEdit')"
      :description="loadError"
    >
    </EmptyState>

    <form v-else @submit.prevent="save">
      <div class="grid grid-cols-1 gap-7 lg:grid-cols-3">

        <!-- Left: main fields -->
        <div class="space-y-5 lg:col-span-2">
          <div>
            <label for="subject-track-slug" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.track') }} <span class="text-danger">*</span></label>
            <select id="subject-track-slug"
              v-model="form.track_slug"
              required
              :disabled="isEdit"
              class="athar-control"
            >
              <option value="" disabled>{{ t('admin.subjectEditor.selectTrack') }}</option>
              <option v-for="track in tracks" :key="track.slug" :value="track.slug">{{ track.title }}</option>
            </select>
          </div>

          <div>
            <label for="subject-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
            <input id="subject-title"
              v-model="form.title"
              type="text"
              required
              :placeholder="t('admin.subjectEditor.titlePlaceholder')"
              class="athar-control"
              :class="{ 'border-danger/40': fieldErrors.title }"
              @input="onTitleInput"
              @blur="validateTitle"
            />
            <p v-if="fieldErrors.title" class="text-danger text-xs mt-1">{{ fieldErrors.title }}</p>
          </div>

          <div>
            <label for="subject-slug" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.subjectEditor.slug') }} <span class="text-danger">*</span></label>
            <div class="flex gap-2">
              <input id="subject-slug"
                v-model="form.slug"
                dir="ltr"
                type="text"
                required
                :placeholder="t('admin.subjectEditor.slugPlaceholder')"
                class="athar-control flex-1 min-w-0 font-mono"
                :class="{ 'border-danger/40': fieldErrors.slug }"
                @input="onSlugInput"
                @blur="validateSlug"
              />
              <button
                type="button"
                @click="regenerateSlug"
                class="athar-btn-secondary shrink-0"
              >
                {{ t('admin.subjectEditor.regenerate') }}
              </button>
            </div>
            <p class="text-xs text-quiet mt-1">{{ t('admin.subjectEditor.slugHint') }}</p>
          </div>

          <div>
            <label for="subject-description" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
            <textarea id="subject-description"
              v-model="form.description"
              rows="4"
              :placeholder="t('admin.subjectEditor.descriptionPlaceholder')"
              class="athar-control py-3"
            />
          </div>
        </div>

        <!-- Right: metadata -->
        <div class="space-y-5 lg:border-s lg:border-divider lg:ps-7">
          <div class="flex min-h-11 items-center justify-between gap-3">
            <p class="text-sm font-medium text-body">{{ t(form.is_published ? 'admin.common.published' : 'admin.common.draft') }}</p>
            <button type="button" role="switch" :aria-checked="form.is_published" :aria-label="t('admin.common.published')" @click="form.is_published = !form.is_published"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
              :class="form.is_published ? 'bg-navy' : 'bg-field'">
              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="form.is_published ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
            </button>
          </div>

          <div class="space-y-5">
            <div>
              <label for="subject-order" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.subjectEditor.displayOrder') }}</label>
              <input id="subject-order"
                v-model.number="form.order"
                type="number"
                min="0"
                class="athar-control !w-32"
              />
            </div>
          </div>

          <!-- SEO -->
          <div class="space-y-5 border-t border-divider pt-5">
            <h3 class="text-sm font-semibold text-body flex items-center gap-1.5">
              <svg class="w-4 h-4 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path stroke-linecap="round" d="m21 21-4.35-4.35"/></svg>
              {{ t('admin.subjectEditor.seoHeading') }}
            </h3>
            <p class="text-xs text-quiet -mt-1">{{ t('admin.subjectEditor.seoHint') }}</p>

            <div>
              <label for="subject-meta-title" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.subjectEditor.metaTitle') }}</label>
              <input id="subject-meta-title"
                v-model="form.meta_title"
                type="text"
                maxlength="70"
                :placeholder="form.title || t('admin.subjectEditor.metaTitlePlaceholder')"
                class="athar-control"
              />
              <p class="text-xs mt-1" :class="(form.meta_title?.length || 0) > 60 ? 'text-warn' : 'text-quiet'">
                {{ t('admin.subjectEditor.aimFor', { n: form.meta_title?.length || 0, max: 70, aim: 60 }) }}
              </p>
            </div>

            <div>
              <label for="subject-meta-description" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.subjectEditor.metaDescription') }}</label>
              <textarea id="subject-meta-description"
                v-model="form.meta_description"
                rows="3"
                maxlength="200"
                :placeholder="form.description || t('admin.subjectEditor.metaDescriptionPlaceholder')"
                class="athar-control py-3"
              />
              <p class="text-xs mt-1" :class="(form.meta_description?.length || 0) > 160 ? 'text-warn' : 'text-quiet'">
                {{ t('admin.subjectEditor.aimFor', { n: form.meta_description?.length || 0, max: 200, aim: 160 }) }}
              </p>
            </div>

            <div>
              <label for="subject-og-image" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.subjectEditor.socialImage') }}</label>
              <input id="subject-og-image"
                v-model="form.og_image"
                type="url"
                dir="ltr"
                :placeholder="t('admin.subjectEditor.socialPlaceholder')"
                class="athar-control"
              />
            </div>
          </div>
        </div>

      </div>
    </form>

    <template #actions="{ close }">
      <p v-if="apiError" role="alert" class="me-auto text-sm text-danger">{{ apiError }}</p>
      <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
      <button type="button" class="athar-btn-primary" :disabled="saving || !!loadError" @click="save">
        {{ t(saving ? 'admin.common.saving' : (isEdit ? 'admin.subjectEditor.saveChanges' : 'admin.subjectEditor.createSubject')) }}
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/common/AppDialog.vue'
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { useFieldErrors } from '@/composables/useFieldErrors'
import { useUnsavedChanges, numberOrUndefined } from '@/composables/useUnsavedChanges'
import EmptyState from '@/components/common/EmptyState.vue'

const { t } = useI18n()

const route = useRoute()
const router = useRouter()
const emit = defineEmits(['saved', 'close'])

const isEdit = computed(() => !!route.params.subject)

const form = ref({
  // Under a track page `slug` is the track's.
  track_slug: route.params.slug || route.query.track || '',
  title: '',
  slug: '',
  description: '',
  order: 0,
  is_published: false,
  meta_title: '',
  meta_description: '',
  og_image: '',
})
const tracks = ref([])
const loadingSubject = ref(isEdit.value)
const loadError = ref('')
const storedSlug = ref(route.params.subject || '')
const saving = ref(false)
const apiError = ref('')
const { errors: fieldErrors, required, onInput, clearAll } = useFieldErrors()
const { markClean } = useUnsavedChanges(() => ({ form: form.value }))
let slugWasEdited = false
if (!isEdit.value) markClean() // a new form asks before dropping typed text too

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
  const name = route.name === 'admin-subject-new' ? 'admin-subject-edit' : route.name
  return router.replace({ name, params: { ...route.params, subject: next } })
}

function validateTitle() {
  required('title', form.value.title, t('admin.subjectEditor.enterTitle'))
}
function validateSlug() {
  required('slug', form.value.slug, t('admin.subjectEditor.enterSlug'))
}
function onTitleInput() {
  onInput('title')
  autofillSlug()
}
function onSlugInput() {
  slugWasEdited = true
  onInput('slug')
}

async function save() {
  if (loadError.value) return
  apiError.value = ''
  clearAll()
  validateTitle()
  validateSlug()
  if (fieldErrors.title || fieldErrors.slug) return
  saving.value = true
  try {
    if (isEdit.value) {
      await adminApi.updateSubject(storedSlug.value, {
        title: form.value.title,
        slug: form.value.slug,
        description: form.value.description,
        order: numberOrUndefined(form.value.order),
        is_published: form.value.is_published,
        meta_title: form.value.meta_title,
        meta_description: form.value.meta_description,
        og_image: form.value.og_image,
      })
      markClean()
      await adoptSlug(form.value.slug)
      emit('saved', storedSlug.value)
      emit('close')
    } else {
      const created = await adminApi.createSubject({ ...form.value, order: numberOrUndefined(form.value.order) })
      slugWasEdited = true
      markClean()
      await adoptSlug(created?.slug)
      emit('saved', storedSlug.value)
      emit('close')
    }
  } catch (e) {
    const data = e.response?.data
    apiError.value = typeof data === 'object'
      ? Object.values(data).flat().join(' ')
      : t('admin.subjectEditor.saveError')
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    tracks.value = await adminApi.listTracks()
  } catch {
    apiError.value = t('admin.subjectEditor.trackListError')
  }
  if (!isEdit.value) return
  try {
    const data = await adminApi.getSubject(storedSlug.value)
    form.value = {
      track_slug: data.track_slug || '',
      title: data.title,
      slug: data.slug,
      description: data.description || '',
      order: data.order ?? 0,
      is_published: data.is_published,
      meta_title: data.meta_title || '',
      meta_description: data.meta_description || '',
      og_image: data.og_image || '',
    }
    slugWasEdited = true
    markClean()
  } catch (e) {
    loadError.value = e.response?.status === 404
      ? t('admin.subjectEditor.notFound')
      : t('admin.subjectEditor.loadError')
  } finally {
    loadingSubject.value = false
  }
})
</script>
