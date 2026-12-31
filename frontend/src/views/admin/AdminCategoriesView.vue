<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="reading">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.categories.title')" :description="t('admin.categories.description')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.categories.newCategory') }}
          </button>
        </template>
      </AdminPageHeader>

      <!-- Learn page banner (powers the public /learn page hero) -->
      <details v-if="features.isEnabled('learn_page_media')" class="bg-white border border-divider rounded-2xl shadow-sm mb-8" open>
        <summary class="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer select-none">
          <div>
            <h2 class="font-semibold text-heading">{{ t('admin.categories.bannerHeading') }}</h2>
            <p class="text-xs text-quiet mt-0.5"><template v-for="(part, i) in t('admin.categories.bannerHint', { path: '{path}' }).split('{path}')" :key="i"><span v-if="i" class="font-mono" dir="ltr">/learn</span>{{ part }}</template></p>
          </div>
          <span v-if="bannerSaved" class="text-xs text-heading font-semibold shrink-0">{{ t('admin.common.saved') }} ✓</span>
        </summary>
        <div class="px-5 pb-5 border-t border-divider pt-5">

          <!-- Live preview — mirrors the actual /learn hero styling -->
          <div
            class="rounded-xl overflow-hidden relative px-6 py-10 mb-4 bg-panel bg-cover bg-center"
            :style="bannerForm.banner_image ? { backgroundImage: `url(${bannerForm.banner_image})` } : {}"
          >
            <p v-if="!bannerForm.banner_image" class="text-xs text-quiet">{{ t('admin.categories.noBannerPreview') }}</p>
            <template v-else>
              <h3
                class="font-semibold mb-1"
                :style="{
                  color: bannerForm.banner_text_color,
                  fontSize: bannerForm.banner_font_size + 'px',
                  textShadow: bannerForm.banner_text_shadow ? '0 1px 6px rgba(0,0,0,.55)' : 'none',
                }"
              >{{ bannerForm.banner_title || t('admin.categories.defaultTitle') }}</h3>
              <p
                :style="{
                  color: bannerForm.banner_text_color,
                  opacity: 0.9,
                  fontSize: Math.max(14, Math.round(bannerForm.banner_font_size * 0.45)) + 'px',
                  textShadow: bannerForm.banner_text_shadow ? '0 1px 6px rgba(0,0,0,.55)' : 'none',
                }"
              >{{ bannerForm.banner_subtitle || t('admin.categories.defaultSubtitle') }}</p>
            </template>
          </div>

          <div class="flex items-center gap-4">
            <div class="w-32 h-20 rounded-xl overflow-hidden bg-panel border border-divider flex items-center justify-center shrink-0">
              <img v-if="bannerForm.banner_image" :src="bannerForm.banner_image" class="w-full h-full object-cover" />
              <span v-else class="text-xs text-quiet">{{ t('admin.categories.noBanner') }}</span>
            </div>
            <div class="flex flex-col gap-2">
              <label class="text-xs font-medium text-navy hover:underline cursor-pointer">
                {{ t(bannerUploading ? 'admin.categories.uploading' : 'admin.categories.uploadImage') }}
                <input type="file" accept="image/*" class="hidden" @change="onBannerUpload" :disabled="bannerUploading" />
              </label>
              <button v-if="bannerForm.banner_image" type="button" @click="bannerForm.banner_image = ''"
                class="text-xs text-quiet hover:text-danger text-start transition-colors">{{ t('admin.categories.removeBanner') }}</button>
            </div>
          </div>
          <div class="mt-4 grid sm:grid-cols-2 gap-4">
            <div>
              <label for="categories-banner-title" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.common.title') }}</label>
              <input id="categories-banner-title" v-model="bannerForm.banner_title" type="text" maxlength="200"
                :placeholder="t('admin.categories.titlePlaceholder')"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="categories-banner-subtitle" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.categories.subtitle') }}</label>
              <input id="categories-banner-subtitle" v-model="bannerForm.banner_subtitle" type="text" maxlength="300"
                :placeholder="t('admin.categories.subtitlePlaceholder')"
                class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
          </div>

          <!-- Text styling -->
          <div class="mt-4 grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label for="categories-banner-text-color" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.categories.textColor') }}</label>
              <div class="flex items-center gap-2">
                <input id="categories-banner-text-color" v-model="bannerForm.banner_text_color" type="color"
                  class="w-10 h-10 rounded-lg border border-divider cursor-pointer p-0.5 shrink-0" />
                <input dir="ltr" :aria-label="t('admin.categories.textColorCode')" v-model="bannerForm.banner_text_color" type="text" maxlength="20"
                  class="w-full border border-divider rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              </div>
            </div>
            <div>
              <label for="categories-banner-font-size" class="block text-xs font-medium text-body mb-1.5">{{ t('admin.categories.fontSize', { n: bannerForm.banner_font_size }) }}</label>
              <input id="categories-banner-font-size" v-model.number="bannerForm.banner_font_size" type="range" min="16" max="56" step="1"
                class="w-full cursor-pointer" />
            </div>
            <div>
              <label class="inline-flex items-center gap-2 text-sm text-body cursor-pointer select-none py-2">
                <input v-model="bannerForm.banner_text_shadow" type="checkbox"
                  class="w-4 h-4 rounded border-field text-navy focus:ring-navy/40" />
                {{ t('admin.categories.textShadow') }}
              </label>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-3">
            <button @click="saveBannerSettings" :disabled="bannerSaving"
              class="bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors min-h-11">
              {{ t(bannerSaving ? 'admin.common.saving' : 'admin.categories.saveBanner') }}
            </button>
            <span v-if="bannerError" class="text-xs text-danger">{{ bannerError }}</span>
          </div>
        </div>
      </details>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.categories.emptyTitle')"
        :description="t('admin.categories.emptyBody')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.categories.createCategory') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-hidden shadow-sm divide-y divide-divider">
        <button v-for="c in items" :key="c.id" @click="startEdit(c)"
          class="w-full text-start px-5 py-4 hover:bg-page transition-colors flex items-center justify-between gap-4">
          <div class="min-w-0">
            <p class="font-medium text-heading truncate">{{ c.title }}</p>
            <p class="text-xs text-quiet truncate mt-0.5">
              {{ c.levels.length ? c.levels.map(l => l.name).join(', ') : t('admin.categories.noLevels') }}
            </p>
          </div>
          <svg class="icon-dir w-4 h-4 text-quiet shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="t(form.id ? 'admin.categories.editCategory' : 'admin.categories.newCategory')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.common.saved') }} ✓</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <button v-if="form.id" type="button" @click="deleteTarget = { id: form.id, title: form.title }"
            class="min-h-11 px-3 text-sm font-semibold text-danger transition-colors">{{ t('admin.common.delete') }}</button>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving" @click="save" class="athar-btn-primary">
            {{ t(saving ? 'admin.common.saving' : (form.id ? 'admin.common.save' : 'admin.common.create')) }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="athar-card space-y-3">
        <div>
          <label for="categories-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
          <input id="categories-title" v-model="form.title" type="text" :placeholder="t('admin.categories.titlePlaceholderForm')"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        </div>

        <div v-if="features.isEnabled('learn_page_media')">
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.icon') }}</label>
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-xl bg-panel flex items-center justify-center overflow-hidden shrink-0">
              <img v-if="form.icon_url" :src="form.icon_url" class="w-full h-full object-cover" />
              <svg v-else class="w-5 h-5 text-quiet" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M4 8h16M4 4h16v16H4V4z"/></svg>
            </div>
            <label class="text-xs font-medium text-navy hover:underline cursor-pointer">
              {{ t(iconUploading ? 'admin.categories.uploading' : 'admin.categories.uploadImage') }}
              <input type="file" accept="image/*" class="hidden" @change="onIconUpload" :disabled="iconUploading" />
            </label>
          </div>
        </div>

        <div>
          <label for="categories-order" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.displayOrder') }}</label>
          <input id="categories-order" v-model.number="form.order" type="number" min="0"
            class="w-32 border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-sm font-medium text-body">{{ t('admin.categories.levels') }}</label>
            <button type="button" @click="addLevel" class="text-xs font-semibold text-navy hover:text-link-hover">{{ t('admin.categories.addLevel') }}</button>
          </div>
          <p class="text-xs text-quiet mb-2">{{ t('admin.categories.levelsHint') }}</p>

          <div v-if="form.levels.length === 0" class="text-sm text-quiet border border-dashed border-divider rounded-xl py-4 text-center">
            {{ t('admin.categories.noLevelsAdd') }}
          </div>
          <div v-for="(lvl, i) in form.levels" :key="i" class="flex items-center gap-2 mb-2">
            <input :aria-label="t('admin.categories.levelName')" v-model="lvl.name" type="text" :placeholder="t('admin.categories.levelName')"
              class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            <button type="button" :aria-label="t('admin.categories.removeLevel')" @click="form.levels.splice(i, 1)"
              class="w-9 h-9 shrink-0 rounded-lg text-quiet hover:text-danger hover:bg-danger-bg flex items-center justify-center transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.categories.deleteHeading') }}</h3>
        <p class="text-sm text-quiet mb-5"><template v-for="(part, i) in t('admin.categories.deleteBody', { name: '{name}' }).split('{name}')" :key="i"><strong v-if="i">{{ deleteTarget.title }}</strong>{{ part }}</template></p>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ t(deleting ? 'admin.common.deleting' : 'admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import EmptyState from '@/components/common/EmptyState.vue'

const { t } = useI18n()

const features = useFeaturesStore()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(null)
const form = reactive({ id: null, title: '', order: 0, levels: [], icon_url: '' })
const saving = ref(false)
const saved = ref(false)
const formError = ref('')
const iconUploading = ref(false)

const deleteTarget = ref(null)
const deleting = ref(false)

const bannerForm = reactive({
  banner_image: '', banner_title: '', banner_subtitle: '',
  banner_text_color: '#ffffff', banner_font_size: 30, banner_text_shadow: false,
})
const bannerUploading = ref(false)
const bannerSaving = ref(false)
const bannerSaved = ref(false)
const bannerError = ref('')

let originalSlug = ''

async function load() {
  loading.value = true
  try {
    items.value = await adminApi.listCategories()
  } catch {
    error.value = t('admin.categories.loadError')
  } finally {
    loading.value = false
  }
}

function startNew() {
  Object.assign(form, { id: null, title: '', order: 0, levels: [], icon_url: '' })
  originalSlug = ''
  formError.value = ''; saved.value = false; editing.value = true
}

function addLevel() {
  form.levels.push({ name: '', slug: '' })
}

async function onIconUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  iconUploading.value = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'category_icon')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error('upload failed')
    form.icon_url = public_url
  } catch {
    formError.value = t('admin.categories.uploadError')
  } finally {
    iconUploading.value = false
    e.target.value = ''
  }
}

async function loadBannerSettings() {
  try {
    const s = await adminApi.getLearnPageSettings()
    bannerForm.banner_image = s.banner_image || ''
    bannerForm.banner_title = s.banner_title || ''
    bannerForm.banner_subtitle = s.banner_subtitle || ''
    bannerForm.banner_text_color = s.banner_text_color || '#ffffff'
    bannerForm.banner_font_size = s.banner_font_size || 30
    bannerForm.banner_text_shadow = !!s.banner_text_shadow
  } catch { /* banner panel just shows empty — not worth surfacing an error here */ }
}

async function onBannerUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  bannerUploading.value = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'banner')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error('upload failed')
    bannerForm.banner_image = public_url
  } catch {
    bannerError.value = t('admin.categories.uploadError')
  } finally {
    bannerUploading.value = false
    e.target.value = ''
  }
}

async function saveBannerSettings() {
  bannerError.value = ''
  bannerSaving.value = true
  try {
    await adminApi.updateLearnPageSettings({
      banner_image: bannerForm.banner_image,
      banner_title: bannerForm.banner_title,
      banner_subtitle: bannerForm.banner_subtitle,
      banner_text_color: bannerForm.banner_text_color,
      banner_font_size: bannerForm.banner_font_size,
      banner_text_shadow: bannerForm.banner_text_shadow,
    })
    bannerSaved.value = true
    setTimeout(() => { bannerSaved.value = false }, 2500)
  } catch {
    bannerError.value = t('admin.categories.bannerError')
  } finally {
    bannerSaving.value = false
  }
}

async function startEdit(row) {
  formError.value = ''; saved.value = false
  try {
    const c = await adminApi.getCategory(row.slug)
    Object.assign(form, {
      id: c.id, title: c.title, order: c.order,
      // Keep each level's existing slug (stable identity) — renaming `name`
      // shouldn't change which tracks it's assigned to. Only brand-new rows
      // (added via "+ Add level") get slug: '' so the backend generates one.
      levels: c.levels.map(l => ({ name: l.name, slug: l.slug })),
      icon_url: c.icon_url || '',
    })
    originalSlug = c.slug
    editing.value = true
  } catch { error.value = t('admin.categories.openError') }
}

async function save() {
  formError.value = ''
  if (!form.title.trim()) { formError.value = t('admin.categories.titleRequired'); return }
  const levels = form.levels.filter(l => l.name.trim()).map(l => ({ name: l.name.trim(), slug: l.slug || undefined }))
  saving.value = true
  try {
    const payload = { title: form.title.trim(), order: form.order || 0, levels, icon_url: form.icon_url }
    const c = form.id
      ? await adminApi.updateCategory(originalSlug, payload)
      : await adminApi.createCategory(payload)
    form.id = c.id
    form.levels = c.levels.map(l => ({ name: l.name, slug: l.slug }))
    form.icon_url = c.icon_url || ''
    originalSlug = c.slug
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await load()
  } catch (e) {
    const data = e?.response?.data
    formError.value = (data && (data.title || data.levels || data.slug)) || t('admin.categories.saveError')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteCategory(originalSlug)
    if (form.id === deleteTarget.value.id) editing.value = null
    deleteTarget.value = null
    await load()
  } catch (e) {
    error.value = e?.response?.data?.detail || t('admin.categories.deleteError')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(() => {
  load()
  loadBannerSettings()
})
</script>
