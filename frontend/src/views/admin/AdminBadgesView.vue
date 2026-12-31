<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.badges.title')" :description="t('admin.badges.subtitle')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.badges.new') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.badges.emptyTitle')"
      :empty-text="t('admin.badges.emptyText')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.badges.create') }}</button>
      </template>
      <AdminRow v-for="b in items" :key="b.id" :title="b.name" :subtitle="`${criteriaLabel(b)} · ${t('admin.badges.earned', { n: b.awarded_count })}`" @open="startEdit(b)">
        <template #lead>
          <img v-if="b.icon_url" :src="b.icon_url" alt="" class="w-full h-full object-cover" />
          <svg v-else class="w-6 h-6 text-highlight" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"/><path d="m8.5 13.5-1.8 7.5L12 18l5.3 3-1.8-7.5"/></svg>
        </template>
        <template #badges>
          <AdminPill v-if="!b.is_active">{{ t('admin.badges.off') }}</AdminPill>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(b)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = b">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <AppDialog
      v-if="editing"
      size="xl"
      :title="form.id ? t('admin.badges.edit') : t('admin.badges.new')"
      :close-label="t('admin.common.close')"
      :guard="form"
      @close="editing = false"
    >
      <div class="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <div class="space-y-5">
          <div>
            <label for="badges-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
            <input id="badges-name" v-model="form.name" type="text" :placeholder="t('admin.badges.namePlaceholder')" class="athar-control" />
          </div>
          <div>
            <label for="badges-description" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
            <textarea id="badges-description" v-model="form.description" rows="2" :placeholder="t('admin.badges.descriptionPlaceholder')" class="athar-control py-3 resize-none" />
          </div>
          <div>
            <label for="badges-reward" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.reward') }}</label>
            <input id="badges-reward" v-model="form.reward" type="text" :placeholder="t('admin.badges.rewardPlaceholder')" class="athar-control" />
          </div>
          <div>
            <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.icon') }}</label>
            <div class="flex items-center gap-3">
              <div class="w-14 h-14 rounded-full bg-panel flex items-center justify-center overflow-hidden shrink-0">
                <img v-if="form.icon_url" :src="form.icon_url" alt="" class="w-full h-full object-cover" />
                <svg v-else class="w-7 h-7 text-highlight" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"/><path d="m8.5 13.5-1.8 7.5L12 18l5.3 3-1.8-7.5"/></svg>
              </div>
              <label class="athar-btn-secondary cursor-pointer">
                {{ uploading ? t('admin.badges.uploading') : t('admin.badges.upload') }}
                <input type="file" accept="image/*" class="hidden" @change="onIconUpload" :disabled="uploading" />
              </label>
            </div>
          </div>
        </div>

        <div class="space-y-5 lg:border-s lg:border-divider lg:ps-7">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-body">{{ t('admin.common.active') }}</p>
              <p class="text-xs text-quiet mt-0.5">{{ t('admin.badges.eligible') }}</p>
            </div>
            <button type="button" role="switch" :aria-checked="form.is_active" :aria-label="t('admin.common.active')" @click="form.is_active = !form.is_active"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
              :class="form.is_active ? 'bg-navy' : 'bg-field'">
              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="form.is_active ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
            </button>
          </div>

          <div>
            <label for="badges-criteria-type" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.awardedWhen') }}</label>
            <select id="badges-criteria-type" v-model="form.criteria_type" class="athar-control">
              <option value="manual">{{ t('admin.badges.manualOption') }}</option>
              <option value="track_complete">{{ t('admin.badges.trackOption') }}</option>
              <option value="lessons_count">{{ t('admin.badges.lessonsOption') }}</option>
              <option value="streak">{{ t('admin.badges.streakOption') }}</option>
            </select>
          </div>

          <div v-if="form.criteria_type === 'track_complete'">
            <label for="badges-criteria-value" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.trackSlug') }}</label>
            <input id="badges-criteria-value" v-model="form.criteria_value" type="text" :placeholder="t('admin.badges.trackSlugPlaceholder')" dir="ltr" class="athar-control" />
          </div>
          <div v-else-if="form.criteria_type === 'lessons_count' || form.criteria_type === 'streak'">
            <label for="badges-criteria-value-2" class="block text-sm font-medium text-body mb-1.5">
              {{ form.criteria_type === 'streak' ? t('admin.badges.streakDays') : t('admin.common.lessons') }}
            </label>
            <input id="badges-criteria-value-2" v-model="form.criteria_value" type="number" min="1" class="athar-control" />
          </div>

          <!-- Grant to a learner: acts at once, so it is not part of the guarded form. -->
          <div v-if="form.id" class="space-y-3 border-t border-divider pt-5">
            <i18n-t scope="global" keypath="admin.badges.earnedBy" tag="p" class="text-xs text-quiet">
              <template #n><span class="text-body font-semibold">{{ awardedCount }}</span></template>
            </i18n-t>
            <p class="text-sm font-medium text-body">{{ t('admin.badges.grantTitle') }}</p>
            <input :aria-label="t('admin.badges.searchUsers')" v-model="grantQuery" type="text" :placeholder="t('admin.badges.searchPlaceholder')" class="athar-control" />
            <p v-if="grantMessage" role="status" class="text-xs text-heading">{{ grantMessage }}</p>
            <div v-if="grantQuery.trim()" class="max-h-48 overflow-y-auto space-y-1">
              <p v-if="grantResults.length === 0" class="text-xs text-quiet py-2">{{ t('admin.badges.noUsers') }}</p>
              <div v-for="u in grantResults" :key="u.id" class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-page">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-heading truncate">{{ u.full_name || u.username }}</p>
                  <p class="text-xs text-quiet truncate">{{ u.email }}</p>
                </div>
                <button type="button" @click="grant(u)" :disabled="granting === u.id" class="athar-btn-secondary shrink-0">
                  {{ granting === u.id ? t('admin.badges.granting') : t('admin.badges.grant') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="saving" @click="save">
          {{ saving ? t('admin.common.saving') : (form.id ? t('admin.common.save') : t('admin.common.create')) }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.badges.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t scope="global" keypath="admin.badges.deleteText" tag="p">
        <template #name><strong>{{ deleteTarget.name }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import AppDialog from '@/components/common/AppDialog.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const form = reactive({ id: null, name: '', description: '', icon_url: '', criteria_type: 'manual', criteria_value: '', reward: '', is_active: true })
const awardedCount = ref(0)
const saving = ref(false)
const formError = ref('')
const uploading = ref(false)

const deleteTarget = ref(null)
const deleting = ref(false)

const users = ref([])
const grantQuery = ref('')
const granting = ref(null)
const grantMessage = ref('')

const grantResults = computed(() => {
  const q = grantQuery.value.trim().toLowerCase()
  if (!q) return []
  return users.value
    .filter(u => `${u.full_name || ''} ${u.email} ${u.username}`.toLowerCase().includes(q))
    .slice(0, 8)
})

async function loadUsers() {
  if (users.value.length) return
  try { users.value = await adminApi.listUsers() } catch { /* grant section stays empty */ }
}

async function grant(u) {
  granting.value = u.id
  grantMessage.value = ''
  try {
    await adminApi.grantBadge(form.id, u.id)
    grantMessage.value = t('admin.badges.granted', { name: u.full_name || u.email })
    grantQuery.value = ''
    const b = await adminApi.getBadge(form.id)
    awardedCount.value = b.awarded_count || 0
  } catch {
    grantMessage.value = t('admin.badges.errors.grant')
  } finally {
    granting.value = null
  }
}

const CRITERIA = ['manual', 'track_complete', 'lessons_count', 'streak']
function criteriaLabel(b) {
  const base = CRITERIA.includes(b.criteria_type) ? t(`admin.badges.criteria.${b.criteria_type}`) : b.criteria_type
  return b.criteria_value ? `${base} (${b.criteria_value})` : base
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    items.value = await adminApi.listBadges()
  } catch {
    error.value = t('admin.badges.errors.load')
  } finally {
    loading.value = false
  }
}

function reset() {
  Object.assign(form, { id: null, name: '', description: '', icon_url: '', criteria_type: 'manual', criteria_value: '', reward: '', is_active: true })
  awardedCount.value = 0
  formError.value = ''
  grantQuery.value = ''
  grantMessage.value = ''
}

function startNew() {
  reset()
  editing.value = true
}

async function startEdit(row) {
  reset()
  error.value = ''
  try {
    const b = await adminApi.getBadge(row.id)
    Object.assign(form, {
      id: b.id, name: b.name, description: b.description, icon_url: b.icon_url,
      criteria_type: b.criteria_type, criteria_value: b.criteria_value, reward: b.reward,
      is_active: b.is_active,
    })
    awardedCount.value = b.awarded_count || 0
    editing.value = true
    loadUsers()
  } catch {
    error.value = t('admin.badges.errors.open')
  }
}

async function onIconUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  uploading.value = true
  try {
    const { upload_url, public_url } = await adminApi.getUploadUrl(file.name, file.type, 'image')
    const res = await fetch(upload_url, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } })
    if (!res.ok) throw new Error('upload failed')
    form.icon_url = public_url
  } catch {
    formError.value = t('admin.badges.errors.upload')
  } finally {
    uploading.value = false
    e.target.value = ''
  }
}

async function save() {
  formError.value = ''
  if (!form.name.trim()) { formError.value = t('admin.badges.errors.name'); return }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      icon_url: form.icon_url,
      criteria_type: form.criteria_type,
      criteria_value: String(form.criteria_value || '').trim(),
      reward: form.reward.trim(),
      is_active: form.is_active,
    }
    if (form.id) await adminApi.updateBadge(form.id, payload)
    else await adminApi.createBadge(payload)
    editing.value = false
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.key || e?.response?.data?.name || e?.response?.data?.criteria_type || t('admin.badges.errors.save')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteBadge(deleteTarget.value.id)
    deleteTarget.value = null
    await load()
  } catch {
    error.value = t('admin.badges.errors.delete')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>
