<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.badges.title')" :description="t('admin.badges.subtitle')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.badges.new') }}
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 4" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.badges.emptyTitle')"
        :description="t('admin.badges.emptyText')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.badges.create') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button v-for="b in items" :key="b.id" @click="startEdit(b)"
          class="text-start bg-white border border-divider rounded-2xl p-4 shadow-sm hover:border-navy/40 transition-colors flex items-center gap-4">
          <div class="w-12 h-12 rounded-full bg-panel flex items-center justify-center overflow-hidden shrink-0">
            <img v-if="b.icon_url" :src="b.icon_url" class="w-full h-full object-cover" />
            <svg v-else class="w-6 h-6 text-highlight" fill="currentColor" viewBox="0 0 24 24"><path d="M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"/><path d="m8.5 13.5-1.8 7.5L12 18l5.3 3-1.8-7.5"/></svg>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="font-semibold text-heading truncate">{{ b.name }}</p>
              <span v-if="!b.is_active" class="text-xs font-semibold px-1.5 py-0.5 rounded-md bg-panel text-quiet">{{ t('admin.badges.off') }}</span>
            </div>
            <p class="text-xs text-quiet mt-0.5">{{ criteriaLabel(b) }} · {{ t('admin.badges.earned', { n: b.awarded_count }) }}</p>
          </div>
        </button>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? t('admin.badges.edit') : t('admin.badges.new')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.badges.savedMark') }}</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? t('admin.common.saving') : (form.id ? t('admin.common.save') : t('admin.common.create')) }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Main -->
        <div class="lg:col-span-2 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="badges-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
              <input id="badges-name" v-model="form.name" type="text" :placeholder="t('admin.badges.namePlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="badges-description" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
              <textarea id="badges-description" v-model="form.description" rows="2" :placeholder="t('admin.badges.descriptionPlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11" />
            </div>
            <div>
              <label for="badges-reward" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.reward') }}</label>
              <input id="badges-reward" v-model="form.reward" type="text" :placeholder="t('admin.badges.rewardPlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
          </div>
        </div>

        <!-- Settings -->
        <div class="lg:col-span-1 space-y-4">
          <div class="athar-card space-y-3">
            <!-- Icon -->
            <div>
              <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.icon') }}</label>
              <div class="flex items-center gap-3">
                <div class="w-14 h-14 rounded-full bg-panel flex items-center justify-center overflow-hidden shrink-0">
                  <img v-if="form.icon_url" :src="form.icon_url" class="w-full h-full object-cover" />
                  <svg v-else class="w-7 h-7 text-highlight" fill="currentColor" viewBox="0 0 24 24"><path d="M12 15a5 5 0 1 0 0-10 5 5 0 0 0 0 10z"/><path d="m8.5 13.5-1.8 7.5L12 18l5.3 3-1.8-7.5"/></svg>
                </div>
                <label class="text-xs font-medium text-navy hover:underline cursor-pointer">
                  {{ uploading ? t('admin.badges.uploading') : t('admin.badges.upload') }}
                  <input type="file" accept="image/*" class="hidden" @change="onIconUpload" :disabled="uploading" />
                </label>
              </div>
            </div>

            <!-- Active -->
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

            <!-- Criteria -->
            <div>
              <label for="badges-criteria-type" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.awardedWhen') }}</label>
              <select id="badges-criteria-type" v-model="form.criteria_type"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
                <option value="manual">{{ t('admin.badges.manualOption') }}</option>
                <option value="track_complete">{{ t('admin.badges.trackOption') }}</option>
                <option value="lessons_count">{{ t('admin.badges.lessonsOption') }}</option>
                <option value="streak">{{ t('admin.badges.streakOption') }}</option>
              </select>
            </div>

            <div v-if="form.criteria_type === 'track_complete'">
              <label for="badges-criteria-value" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.badges.trackSlug') }}</label>
              <input id="badges-criteria-value" v-model="form.criteria_value" type="text" :placeholder="t('admin.badges.trackSlugPlaceholder')" dir="ltr"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div v-else-if="form.criteria_type === 'lessons_count' || form.criteria_type === 'streak'">
              <label for="badges-criteria-value-2" class="block text-sm font-medium text-body mb-1.5">
                {{ form.criteria_type === 'streak' ? t('admin.badges.streakDays') : t('admin.common.lessons') }}
              </label>
              <input id="badges-criteria-value-2" v-model="form.criteria_value" type="number" min="1"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>

            <div v-if="form.id" class="pt-3 border-t border-divider text-xs text-quiet">
              <i18n-t keypath="admin.badges.earnedBy" tag="p">
                <template #n><span class="text-body font-semibold">{{ form.awarded_count }}</span></template>
              </i18n-t>
            </div>

            <button v-if="form.id" @click="deleteTarget = { id: form.id, name: form.name }"
              class="w-full text-sm text-danger border border-danger/40 hover:bg-danger-bg rounded-xl py-2 transition-colors min-h-11">
              {{ t('admin.badges.delete') }}
            </button>
          </div>

          <!-- Grant to a learner -->
          <div v-if="form.id" class="athar-card space-y-3">
            <p class="text-sm font-medium text-body">{{ t('admin.badges.grantTitle') }}</p>
            <input :aria-label="t('admin.badges.searchUsers')" v-model="grantQuery" type="text" :placeholder="t('admin.badges.searchPlaceholder')"
              class="w-full border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            <p v-if="grantMessage" class="text-xs text-heading">{{ grantMessage }}</p>
            <div v-if="grantQuery.trim()" class="max-h-48 overflow-y-auto space-y-1">
              <p v-if="grantResults.length === 0" class="text-xs text-quiet py-2">{{ t('admin.badges.noUsers') }}</p>
              <div v-for="u in grantResults" :key="u.id" class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-page">
                <div class="min-w-0">
                  <p class="text-xs font-medium text-heading truncate">{{ u.full_name || u.username }}</p>
                  <p class="text-xs text-quiet truncate">{{ u.email }}</p>
                </div>
                <button @click="grant(u)" :disabled="granting === u.id"
                  class="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-navy/10 text-navy hover:bg-navy/20 disabled:opacity-60 transition-colors">
                  {{ granting === u.id ? t('admin.badges.granting') : t('admin.badges.grant') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.badges.deleteTitle') }}</h3>
        <i18n-t keypath="admin.badges.deleteText" tag="p" class="text-sm text-quiet mb-5">
          <template #name><strong>{{ deleteTarget.name }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deleting ? t('admin.common.deleting') : t('admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(null)
const form = reactive({ id: null, name: '', description: '', icon_url: '', criteria_type: 'manual', criteria_value: '', reward: '', is_active: true, awarded_count: 0 })
const saving = ref(false)
const saved = ref(false)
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
    form.awarded_count = b.awarded_count || 0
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
  try {
    items.value = await adminApi.listBadges()
  } catch {
    error.value = t('admin.badges.errors.load')
  } finally {
    loading.value = false
  }
}

function reset() {
  Object.assign(form, { id: null, name: '', description: '', icon_url: '', criteria_type: 'manual', criteria_value: '', reward: '', is_active: true, awarded_count: 0 })
  formError.value = ''
  saved.value = false
  grantQuery.value = ''
  grantMessage.value = ''
}

function startNew() {
  reset()
  editing.value = true
}

async function startEdit(row) {
  reset()
  try {
    const b = await adminApi.getBadge(row.id)
    Object.assign(form, {
      id: b.id, name: b.name, description: b.description, icon_url: b.icon_url,
      criteria_type: b.criteria_type, criteria_value: b.criteria_value, reward: b.reward,
      is_active: b.is_active, awarded_count: b.awarded_count || 0,
    })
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
    const b = form.id
      ? await adminApi.updateBadge(form.id, payload)
      : await adminApi.createBadge(payload)
    form.id = b.id
    form.awarded_count = b.awarded_count || 0
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await load()
    loadUsers()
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
    if (form.id === deleteTarget.value.id) editing.value = null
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
