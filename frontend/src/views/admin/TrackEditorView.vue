<template>
  <!-- Pattern: Form -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="isEdit ? 'Edit track' : 'New track'">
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
          {{ saving ? 'Saving…' : (isEdit ? 'Save Changes' : 'Create Track') }}
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="loadingTrack" class="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
      <div class="lg:col-span-2 bg-panel rounded-2xl h-64" />
      <div class="bg-panel rounded-2xl h-48" />
    </div>

    <EmptyState
      v-else-if="loadError"
      title="Nothing to edit here"
      :description="loadError"
    />

    <form v-else @submit.prevent="save">
      <div v-if="apiError" class="mb-6 bg-danger-bg border border-danger/40 text-danger px-4 py-3 rounded-xl text-sm">
        {{ apiError }}
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">

        <!-- Left: main fields -->
        <div class="lg:col-span-2 athar-card space-y-3">
          <div>
            <label for="track-title" class="block text-sm font-medium text-body mb-1.5">Title <span class="text-danger">*</span></label>
            <input id="track-title"
              v-model="form.title"
              type="text"
              required
              placeholder="e.g. Foundations of Islam"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              :class="{ 'border-danger/40': fieldErrors.title }"
              @input="onTitleInput"
              @blur="validateTitle"
            />
            <p v-if="fieldErrors.title" class="text-danger text-xs mt-1">{{ fieldErrors.title }}</p>
          </div>

          <div>
            <label for="track-slug" class="block text-sm font-medium text-body mb-1.5">Slug <span class="text-danger">*</span></label>
            <div class="flex gap-2">
              <input id="track-slug"
                v-model="form.slug"
                type="text"
                required
                placeholder="e.g. foundations-of-islam"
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
            <label for="track-description" class="block text-sm font-medium text-body mb-1.5">Description</label>
            <textarea id="track-description"
              v-model="form.description"
              rows="4"
              placeholder="Short description of this track…"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
            />
          </div>
        </div>

        <!-- Right: metadata + thumbnail -->
        <div class="lg:col-span-1 lg:sticky lg:top-24 space-y-4">
          <div class="athar-card space-y-3">
            <div v-if="features.isEnabled('learn_page_media')">
              <label class="block text-sm font-medium text-body mb-1.5">Thumbnail</label>
              <img
                v-if="thumbnailValid"
                :src="form.thumbnail_url"
                class="rounded-xl aspect-video object-cover w-full mb-2"
                alt="Thumbnail preview"
              />
              <div v-else class="mb-2 rounded-xl aspect-video bg-page border border-divider flex items-center justify-center">
                <span class="text-xs text-quiet">Preview</span>
              </div>
              <label class="text-xs font-medium text-navy hover:underline cursor-pointer">
                {{ uploading ? 'Uploading…' : 'Upload image' }}
                <input type="file" accept="image/*" class="hidden" @change="onThumbnailUpload" :disabled="uploading" />
              </label>
            </div>
            <div v-else>
              <label for="track-thumbnail-url" class="block text-sm font-medium text-body mb-1.5">Thumbnail URL</label>
              <input id="track-thumbnail-url"
                v-model="form.thumbnail_url"
                type="url"
                placeholder="https://…"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
              <img
                v-if="thumbnailValid"
                :src="form.thumbnail_url"
                class="rounded-xl aspect-video object-cover w-full mt-2"
                alt="Thumbnail preview"
              />
              <div v-else class="mt-2 rounded-xl aspect-video bg-page border border-divider flex items-center justify-center">
                <span class="text-xs text-quiet">Preview</span>
              </div>
            </div>

            <div>
              <label for="track-order" class="block text-sm font-medium text-body mb-1.5">Display Order</label>
              <input id="track-order"
                v-model.number="form.order"
                type="number"
                min="0"
                class="w-32 border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
            </div>

            <div>
              <label for="track-category-slug" class="block text-sm font-medium text-body mb-1.5">Category</label>
              <select id="track-category-slug"
                v-model="form.category_slug"
                @change="form.level_slug = ''"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              >
                <option value="">No category</option>
                <option v-for="c in categories" :key="c.slug" :value="c.slug">{{ c.title }}</option>
              </select>
            </div>

            <div v-if="selectedCategory">
              <label for="track-level-slug" class="block text-sm font-medium text-body mb-1.5">Level</label>
              <select id="track-level-slug"
                v-model="form.level_slug"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              >
                <option value="">No level</option>
                <option v-for="l in selectedCategory.levels" :key="l.slug" :value="l.slug">{{ l.name }}</option>
              </select>
            </div>
          </div>

          <!-- Audience -->
          <div class="athar-card">
            <p class="text-sm font-medium text-body mb-1">Who can see this track</p>
            <p class="text-xs text-quiet mb-3">Publish to a few testers first, then switch to "All users" once you're happy with it.</p>
            <div class="flex gap-2">
              <button type="button" @click="form.audience = 'all'"
                class="min-h-11 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
                :class="form.audience === 'all' ? 'border-navy bg-navy/5 text-navy' : 'border-divider text-quiet hover:bg-page'">
                All users
              </button>
              <button type="button" @click="form.audience = 'selected'"
                class="min-h-11 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
                :class="form.audience === 'selected' ? 'border-navy bg-navy/5 text-navy' : 'border-divider text-quiet hover:bg-page'">
                Selected users
              </button>
            </div>

            <div v-if="form.audience === 'selected'" class="mt-3">
              <div v-if="form.allowed_user_ids.length" class="flex flex-wrap gap-1.5 mb-2">
                <span v-for="uid in form.allowed_user_ids" :key="uid"
                  class="inline-flex items-center gap-1.5 text-xs bg-panel text-body rounded-full ps-2.5 pe-1 py-1">
                  {{ userLabel(uid) }}
                  <button aria-label="Remove user" @click="removeUser(uid)" class="w-4 h-4 rounded-full inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                </span>
              </div>
              <div class="relative">
                <input aria-label="Search users" v-model="userSearch" @input="onUserSearch" type="text"
                  placeholder="Search users by email or name…"
                  class="w-full border border-divider rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
                <div v-if="userResults.length"
                  class="absolute z-10 mt-1 w-full bg-white border border-divider rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  <button v-for="u in userResults" :key="u.id" @click="addUser(u)"
                    class="w-full text-left px-4 py-2 text-sm hover:bg-page flex items-center justify-between gap-2"
                    :class="form.allowed_user_ids.includes(u.id) ? 'opacity-50 pointer-events-none' : ''">
                    <span class="truncate">
                      <span class="text-heading">{{ u.full_name || u.username }}</span>
                      <span class="text-quiet ms-1.5">{{ u.email }}</span>
                    </span>
                  </button>
                </div>
              </div>
              <p class="text-xs text-quiet mt-1.5">Only these users will see this track while it's published.</p>
            </div>
          </div>

          <!-- SEO -->
          <div class="athar-card space-y-3">
            <div class="flex items-center justify-between">
              <h3 class="text-sm font-semibold text-body flex items-center gap-1.5">
                <svg class="w-4 h-4 text-quiet" fill="none" stroke="currentColor" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path stroke-linecap="round" d="m21 21-4.35-4.35"/></svg>
                Search & Social (SEO)
              </h3>
            </div>
            <p class="text-xs text-quiet -mt-1">Optional. Left blank, Google uses the title &amp; description above.</p>

            <div>
              <label for="track-meta-title" class="block text-xs font-medium text-body mb-1.5">Meta Title</label>
              <input id="track-meta-title"
                v-model="form.meta_title"
                type="text"
                maxlength="70"
                :placeholder="form.title || 'Defaults to track title'"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
              <p class="text-xs mt-1" :class="(form.meta_title?.length || 0) > 60 ? 'text-warn' : 'text-quiet'">
                {{ form.meta_title?.length || 0 }}/70 — aim for ≤ 60
              </p>
            </div>

            <div>
              <label for="track-meta-description" class="block text-xs font-medium text-body mb-1.5">Meta Description</label>
              <textarea id="track-meta-description"
                v-model="form.meta_description"
                rows="3"
                maxlength="200"
                :placeholder="form.description || 'Defaults to track description'"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"
              />
              <p class="text-xs mt-1" :class="(form.meta_description?.length || 0) > 160 ? 'text-warn' : 'text-quiet'">
                {{ form.meta_description?.length || 0 }}/200 — aim for ≤ 160
              </p>
            </div>

            <div>
              <label for="track-og-image" class="block text-xs font-medium text-body mb-1.5">Social Image URL</label>
              <input id="track-og-image"
                v-model="form.og_image"
                type="url"
                :placeholder="form.thumbnail_url || 'https://… (defaults to thumbnail)'"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
              />
              <p class="text-xs text-quiet mt-1">Shown when shared on social. 1200×630 recommended.</p>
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
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import { useFieldErrors } from '@/composables/useFieldErrors'
import { useUnsavedChanges, numberOrUndefined } from '@/composables/useUnsavedChanges'
import EmptyState from '@/components/common/EmptyState.vue'

const route = useRoute()
const router = useRouter()
const features = useFeaturesStore()
const uploading = ref(false)

const isEdit = computed(() => !!route.params.slug)

const form = ref({
  title: '', slug: '', description: '', thumbnail_url: '', order: 0, is_published: false,
  category_slug: '', level_slug: '', audience: 'all', allowed_user_ids: [],
  meta_title: '', meta_description: '', og_image: '',
})
const loadingTrack = ref(false)
const loadError = ref('')
const storedSlug = ref(route.params.slug || '')
const saving = ref(false)
const saved = ref(false)
const apiError = ref('')
const { errors: fieldErrors, required, onInput, clearAll } = useFieldErrors()
const { markClean } = useUnsavedChanges(() => ({ form: form.value }))
let slugWasEdited = false

function validateTitle() {
  required('title', form.value.title, 'Enter a track title.')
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

const categories = ref([])
const selectedCategory = computed(() => categories.value.find(c => c.slug === form.value.category_slug) || null)

const userSearch = ref('')
const userResults = ref([])
const userCache = reactive({})
let userSearchTimer = null

function userLabel(uid) {
  const u = userCache[uid]
  return u ? (u.email || u.username || uid) : '…'
}

function onUserSearch() {
  clearTimeout(userSearchTimer)
  const q = userSearch.value.trim()
  if (!q) { userResults.value = []; return }
  userSearchTimer = setTimeout(async () => {
    try {
      const users = await adminApi.searchFeatureUsers(q)
      users.forEach(u => { userCache[u.id] = u })
      userResults.value = users
    } catch { userResults.value = [] }
  }, 250)
}

function addUser(u) {
  if (!form.value.allowed_user_ids.includes(u.id)) form.value.allowed_user_ids.push(u.id)
  userCache[u.id] = u
  userSearch.value = ''
  userResults.value = []
}
function removeUser(uid) {
  form.value.allowed_user_ids = form.value.allowed_user_ids.filter(id => id !== uid)
}

const thumbnailValid = computed(() => form.value.thumbnail_url?.startsWith('http'))

async function onThumbnailUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'thumbnail')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error('upload failed')
    form.value.thumbnail_url = public_url
  } catch {
    apiError.value = 'Image upload failed.'
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

function slugify(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function autofillSlug() {
  if (!slugWasEdited) {
    form.value.slug = slugify(form.value.title)
  }
}

function regenerateSlug() {
  form.value.slug = slugify(form.value.title)
  slugWasEdited = false
}

function adoptSlug(newSlug) {
  const next = (newSlug || '').trim()
  if (!next || next === storedSlug.value) return
  storedSlug.value = next
  router.replace({ name: 'admin-track-edit', params: { slug: next } })
}

function payloadFromForm() {
  return { ...form.value, order: numberOrUndefined(form.value.order) }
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
      await adminApi.updateTrack(storedSlug.value, payloadFromForm())
      markClean()
      adoptSlug(form.value.slug)
      saved.value = true
      setTimeout(() => { saved.value = false }, 2500)
    } else {
      const created = await adminApi.createTrack(payloadFromForm())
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
      : 'Could not save track.'
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  adminApi.listCategories().then(list => { categories.value = list }).catch(() => {})

  if (!isEdit.value) return
  loadingTrack.value = true
  try {
    const data = await adminApi.getTrack(storedSlug.value)
    form.value = {
      title: data.title,
      slug: data.slug,
      description: data.description || '',
      thumbnail_url: data.thumbnail_url || '',
      order: data.order ?? 0,
      is_published: data.is_published,
      category_slug: data.category?.slug || '',
      level_slug: data.level?.slug || '',
      audience: data.audience || 'all',
      allowed_user_ids: [...(data.allowed_user_ids || [])],
      meta_title: data.meta_title || '',
      meta_description: data.meta_description || '',
      og_image: data.og_image || '',
    }
    slugWasEdited = true
    markClean()
    if (form.value.allowed_user_ids.length) {
      try {
        const users = await adminApi.resolveFeatureUsers(form.value.allowed_user_ids)
        users.forEach(u => { userCache[u.id] = u })
      } catch { /* labels just show as … */ }
    }
  } catch (e) {
    loadError.value = e.response?.status === 404
      ? 'Track not found.'
      : 'Could not load this track. Refresh the page and try again.'
  } finally {
    loadingTrack.value = false
  }
})
</script>
