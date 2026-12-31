<template>
  <!-- Pattern: Form -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="isEdit ? 'Edit subject' : 'New subject'">
      <template #meta>
        <p v-if="saved" class="mt-1 text-sm font-medium text-heading">Saved</p>
      </template>
      <template #actions>
        <button
          type="button"
          :aria-pressed="form.is_published"
          @click="form.is_published = !form.is_published"
          class="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-body"
        >
          {{ form.is_published ? 'Published' : 'Draft' }}
          <span
            class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
            :class="form.is_published ? 'bg-navy' : 'bg-field'"
          >
            <span
              class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
              :class="form.is_published ? 'translate-x-5' : 'translate-x-1.5'"
            />
          </span>
        </button>
        <RouterLink to="/admin" class="min-h-11 inline-flex items-center px-2 text-sm font-semibold text-body hover:text-heading transition-colors">
          Cancel
        </RouterLink>
        <button
          type="button"
          :disabled="saving || !!loadError"
          @click="save"
          class="athar-btn-primary"
        >
          {{ saving ? 'Saving…' : (isEdit ? 'Save Changes' : 'Create Subject') }}
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="loadingSubject" class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
      <div class="lg:col-span-2 bg-panel rounded-2xl h-64" />
      <div class="bg-panel rounded-2xl h-48" />
    </div>

    <EmptyState
      v-else-if="loadError"
      title="Nothing to edit here"
      :description="loadError"
    >
    </EmptyState>

    <form v-else @submit.prevent="save">
      <div v-if="apiError" class="mb-6 bg-danger-bg border border-danger/40 text-danger px-4 py-3 rounded-xl text-sm">
        {{ apiError }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Left: main fields -->
        <div class="lg:col-span-2 athar-card space-y-3">
          <div>
            <label for="subject-track-slug" class="block text-sm font-medium text-body mb-1.5">Track <span class="text-danger">*</span></label>
            <select id="subject-track-slug"
              v-model="form.track_slug"
              required
              :disabled="isEdit"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 bg-white disabled:bg-page disabled:text-quiet min-h-11"
            >
              <option value="" disabled>Select a track…</option>
              <option v-for="t in tracks" :key="t.slug" :value="t.slug">{{ t.title }}</option>
            </select>
          </div>

          <div>
            <label for="subject-title" class="block text-sm font-medium text-body mb-1.5">Title <span class="text-danger">*</span></label>
            <input id="subject-title"
              v-model="form.title"
              type="text"
              required
              placeholder="e.g. Pillars of Islam"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              :class="{ 'border-danger/40': fieldErrors.title }"
              @input="onTitleInput"
              @blur="validateTitle"
            />
            <p v-if="fieldErrors.title" class="text-danger text-xs mt-1">{{ fieldErrors.title }}</p>
          </div>

          <div>
            <label for="subject-slug" class="block text-sm font-medium text-body mb-1.5">Slug <span class="text-danger">*</span></label>
            <div class="flex gap-2">
              <input id="subject-slug"
                v-model="form.slug"
                type="text"
                required
                placeholder="e.g. pillars-of-islam"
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
                Regenerate
              </button>
            </div>
            <p class="text-xs text-quiet mt-1">URL-safe identifier. Auto-filled from title.</p>
          </div>

          <div>
            <label for="subject-description" class="block text-sm font-medium text-body mb-1.5">Description</label>
            <textarea id="subject-description"
              v-model="form.description"
              rows="4"
              placeholder="Short description of this subject…"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
            />
          </div>
        </div>

        <!-- Right: metadata -->
        <div class="lg:col-span-1 lg:sticky lg:top-24 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="subject-order" class="block text-sm font-medium text-body mb-1.5">Display Order</label>
              <input id="subject-order"
                v-model.number="form.order"
                type="number"
                min="0"
                class="w-32 border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
          </div>

          <!-- SEO -->
          <div class="athar-card space-y-3">
            <h3 class="text-sm font-semibold text-body flex items-center gap-1.5">
              <svg class="w-4 h-4 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path stroke-linecap="round" d="m21 21-4.35-4.35"/></svg>
              Search & Social (SEO)
            </h3>
            <p class="text-xs text-quiet -mt-1">Optional. Left blank, Google uses the title &amp; description.</p>

            <div>
              <label for="subject-meta-title" class="block text-xs font-medium text-body mb-1.5">Meta Title</label>
              <input id="subject-meta-title"
                v-model="form.meta_title"
                type="text"
                maxlength="70"
                :placeholder="form.title || 'Defaults to subject title'"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
              <p class="text-xs mt-1" :class="(form.meta_title?.length || 0) > 60 ? 'text-warn' : 'text-quiet'">
                {{ form.meta_title?.length || 0 }}/70 — aim for ≤ 60
              </p>
            </div>

            <div>
              <label for="subject-meta-description" class="block text-xs font-medium text-body mb-1.5">Meta Description</label>
              <textarea id="subject-meta-description"
                v-model="form.meta_description"
                rows="3"
                maxlength="200"
                :placeholder="form.description || 'Defaults to subject description'"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
              />
              <p class="text-xs mt-1" :class="(form.meta_description?.length || 0) > 160 ? 'text-warn' : 'text-quiet'">
                {{ form.meta_description?.length || 0 }}/200 — aim for ≤ 160
              </p>
            </div>

            <div>
              <label for="subject-og-image" class="block text-xs font-medium text-body mb-1.5">Social Image URL</label>
              <input id="subject-og-image"
                v-model="form.og_image"
                type="url"
                placeholder="https://… (1200×630 recommended)"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>
          </div>
        </div>

      </div>
    </form>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { useFieldErrors } from '@/composables/useFieldErrors'
import { useUnsavedChanges, numberOrUndefined } from '@/composables/useUnsavedChanges'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()

const isEdit = computed(() => !!route.params.slug)

const form = ref({
  track_slug: route.query.track || '',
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
const loadingSubject = ref(false)
const loadError = ref('')
const storedSlug = ref(route.params.slug || '')
const saving = ref(false)
const saved = ref(false)
const apiError = ref('')
const { errors: fieldErrors, required, onInput, clearAll } = useFieldErrors()
const { markClean } = useUnsavedChanges(() => ({ form: form.value }))
let slugWasEdited = false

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
  router.replace({ name: 'admin-subject-edit', params: { slug: next } })
}

function validateTitle() {
  required('title', form.value.title, 'Enter a subject title.')
}
function validateSlug() {
  required('slug', form.value.slug, 'Enter a URL slug.')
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
  saved.value = false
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
      adoptSlug(form.value.slug)
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
    } else {
      const created = await adminApi.createSubject({ ...form.value, order: numberOrUndefined(form.value.order) })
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
      : 'Could not save subject.'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    tracks.value = await adminApi.listTracks()
  } catch {
    apiError.value = 'Could not load the track list.'
  }
  if (!isEdit.value) return
  loadingSubject.value = true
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
      ? 'Subject not found.'
      : 'Could not load this subject. Refresh the page and try again.'
  } finally {
    loadingSubject.value = false
  }
})
</script>
