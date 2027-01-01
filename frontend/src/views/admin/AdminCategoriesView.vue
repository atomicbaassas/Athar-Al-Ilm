<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.categories.title')" :description="t('admin.categories.description')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.categories.newCategory') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.categories.emptyTitle')"
      :empty-text="t('admin.categories.emptyBody')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.categories.createCategory') }}</button>
      </template>
      <AdminRow v-for="c in items" :key="c.id" :title="c.title" :subtitle="c.levels.length ? c.levels.map(l => l.name).join(', ') : t('admin.categories.noLevels')" @open="startEdit(c)">
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(c)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = c">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <!-- Learn page banner (powers the public /learn page hero) -->
    <details v-if="features.isEnabled('learn_page_media')" class="bg-card border border-divider rounded-card" open>
      <summary class="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer select-none">
        <div>
          <h2 class="font-semibold text-heading">{{ t('admin.categories.bannerHeading') }}</h2>
          <p class="text-xs text-quiet mt-0.5"><template v-for="(part, i) in t('admin.categories.bannerHint', { path: '{path}' }).split('{path}')" :key="i"><span v-if="i" class="font-mono" dir="ltr">/learn</span>{{ part }}</template></p>
        </div>
        <span v-if="bannerSaved" role="status" class="text-xs text-heading font-semibold shrink-0">{{ t('admin.common.saved') }} ✓</span>
      </summary>
      <div class="px-5 pb-5 border-t border-divider pt-5">

        <!-- Live preview — mirrors the actual /learn hero styling -->
        <div
          class="rounded-card overflow-hidden relative px-6 py-10 mb-4 bg-panel bg-cover bg-center"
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
          <div class="w-32 h-20 rounded-card overflow-hidden bg-panel border border-divider flex items-center justify-center shrink-0">
            <img v-if="bannerForm.banner_image" :src="bannerForm.banner_image" alt="" class="w-full h-full object-cover" />
            <span v-else class="text-xs text-quiet">{{ t('admin.categories.noBanner') }}</span>
          </div>
          <div class="flex flex-col items-start gap-2">
            <label class="athar-btn-secondary cursor-pointer">
              {{ t(bannerUploading ? 'admin.categories.uploading' : 'admin.categories.uploadImage') }}
              <input type="file" accept="image/*" class="hidden" @change="onBannerUpload" :disabled="bannerUploading" />
            </label>
            <button v-if="bannerForm.banner_image" type="button" @click="bannerForm.banner_image = ''"
              class="min-h-11 text-xs text-quiet hover:text-danger text-start transition-colors">{{ t('admin.categories.removeBanner') }}</button>
          </div>
        </div>
        <div class="mt-4 grid sm:grid-cols-2 gap-4">
          <div>
            <label for="categories-banner-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }}</label>
            <input id="categories-banner-title" v-model="bannerForm.banner_title" type="text" maxlength="200"
              :placeholder="t('admin.categories.titlePlaceholder')" class="athar-control" />
          </div>
          <div>
            <label for="categories-banner-subtitle" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.subtitle') }}</label>
            <input id="categories-banner-subtitle" v-model="bannerForm.banner_subtitle" type="text" maxlength="300"
              :placeholder="t('admin.categories.subtitlePlaceholder')" class="athar-control" />
          </div>
        </div>

        <!-- Text styling -->
        <div class="mt-4 grid sm:grid-cols-3 gap-4 items-end">
          <div>
            <label for="categories-banner-text-color" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.textColor') }}</label>
            <div class="flex items-center gap-2">
              <input id="categories-banner-text-color" v-model="bannerForm.banner_text_color" type="color"
                class="w-11 h-11 rounded-control border border-divider cursor-pointer p-0.5 shrink-0" />
              <input dir="ltr" :aria-label="t('admin.categories.textColorCode')" v-model="bannerForm.banner_text_color" type="text" maxlength="20"
                class="athar-control min-w-0 font-mono" />
            </div>
          </div>
          <div>
            <label for="categories-banner-font-size" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.fontSize', { n: bannerForm.banner_font_size }) }}</label>
            <input id="categories-banner-font-size" v-model.number="bannerForm.banner_font_size" type="range" min="16" max="56" step="1"
              class="w-full min-h-11 cursor-pointer" />
          </div>
          <div>
            <label class="inline-flex min-h-11 items-center gap-2 text-sm text-body cursor-pointer select-none">
              <input v-model="bannerForm.banner_text_shadow" type="checkbox" class="w-4 h-4 accent-navy" />
              {{ t('admin.categories.textShadow') }}
            </label>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-3">
          <button type="button" @click="saveBannerSettings" :disabled="bannerSaving" class="athar-btn-secondary">
            {{ t(bannerSaving ? 'admin.common.saving' : 'admin.categories.saveBanner') }}
          </button>
          <span v-if="bannerError" role="alert" class="text-sm text-danger">{{ bannerError }}</span>
        </div>
      </div>
    </details>

    <AppDialog
      v-if="editing"
      size="lg"
      :title="t(form.id ? 'admin.categories.editCategory' : 'admin.categories.newCategory')"
      :close-label="t('admin.common.close')"
      :guard="form"
      @close="editing = false"
    >
      <div class="space-y-5">
        <div>
          <label for="categories-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
          <input id="categories-title" v-model="form.title" type="text" :placeholder="t('admin.categories.titlePlaceholderForm')" class="athar-control" />
        </div>

        <div v-if="features.isEnabled('learn_page_media')">
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.icon') }}</label>
          <div class="flex items-center gap-3">
            <div class="w-12 h-12 rounded-control bg-panel flex items-center justify-center overflow-hidden shrink-0">
              <img v-if="form.icon_url" :src="form.icon_url" alt="" class="w-full h-full object-cover" />
              <i v-else class="pi pi-image text-quiet" aria-hidden="true" />
            </div>
            <label class="athar-btn-secondary cursor-pointer">
              {{ t(iconUploading ? 'admin.categories.uploading' : 'admin.categories.uploadImage') }}
              <input type="file" accept="image/*" class="hidden" @change="onIconUpload" :disabled="iconUploading" />
            </label>
          </div>
        </div>

        <div>
          <label for="categories-order" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.categories.displayOrder') }}</label>
          <input id="categories-order" v-model.number="form.order" type="number" min="0" class="athar-control w-32" />
        </div>

        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label class="block text-sm font-medium text-body">{{ t('admin.categories.levels') }}</label>
            <button type="button" @click="addLevel" class="min-h-11 text-sm font-semibold text-navy hover:text-link-hover">{{ t('admin.categories.addLevel') }}</button>
          </div>
          <p class="text-xs text-quiet mb-2">{{ t('admin.categories.levelsHint') }}</p>

          <div v-if="form.levels.length === 0" class="text-sm text-quiet border border-dashed border-divider rounded-control py-4 text-center">
            {{ t('admin.categories.noLevelsAdd') }}
          </div>
          <div v-for="(lvl, i) in form.levels" :key="i" class="flex items-center gap-2 mb-2">
            <input :aria-label="t('admin.categories.levelName')" v-model="lvl.name" type="text" :placeholder="t('admin.categories.levelName')" class="athar-control min-w-0 flex-1" />
            <button type="button" :aria-label="t('admin.categories.removeLevel')" @click="form.levels.splice(i, 1)"
              class="w-11 h-11 shrink-0 rounded-control text-quiet hover:text-danger hover:bg-danger-bg flex items-center justify-center transition-colors">
              <i class="pi pi-times" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="saving" @click="save">
          {{ t(saving ? 'admin.common.saving' : (form.id ? 'admin.common.save' : 'admin.common.create')) }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.categories.deleteHeading')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <p><template v-for="(part, i) in t('admin.categories.deleteBody', { name: '{name}' }).split('{name}')" :key="i"><strong v-if="i">{{ deleteTarget.title }}</strong>{{ part }}</template></p>
    </ConfirmDelete>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import AppDialog from '@/components/common/AppDialog.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'

const { t } = useI18n()

const features = useFeaturesStore()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const form = reactive({ id: null, title: '', order: 0, levels: [], icon_url: '' })
const saving = ref(false)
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
  error.value = ''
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
  formError.value = ''; editing.value = true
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
  formError.value = ''; error.value = ''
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
    if (form.id) await adminApi.updateCategory(originalSlug, payload)
    else await adminApi.createCategory(payload)
    editing.value = false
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
    await adminApi.deleteCategory(deleteTarget.value.slug)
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
