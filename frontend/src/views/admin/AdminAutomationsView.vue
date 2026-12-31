<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.automations.title')" :description="t('admin.automations.subtitle')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.automations.new') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.automations.emptyTitle')"
      :empty-text="t('admin.automations.emptyText')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.automations.create') }}</button>
      </template>
      <AdminRow v-for="w in items" :key="w.id" :title="w.name" :subtitle="scheduleLabel(w)" @open="startEdit(w)">
        <template #badges>
          <AdminPill :tone="w.is_active ? 'on' : 'off'">{{ w.is_active ? t('admin.common.active') : t('admin.automations.paused') }}</AdminPill>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(w)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = w">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <AppDialog
      v-if="editing"
      size="xl"
      :title="form.id ? t('admin.automations.edit') : t('admin.automations.new')"
      :close-label="t('admin.common.close')"
      :guard="form"
      @close="editing = false"
    >
      <div class="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <!-- When and to whom -->
        <div class="space-y-5">
          <div>
            <label for="automations-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
            <input id="automations-name" v-model="form.name" type="text" :placeholder="t('admin.automations.namePlaceholder')" class="athar-control" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="automations-trigger-event" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.trigger') }}</label>
              <select id="automations-trigger-event" v-model="form.trigger_event" class="athar-control">
                <option value="track_started">{{ t('admin.automations.triggerStartedUnfinished') }}</option>
                <option value="track_completed">{{ t('admin.automations.triggers.track_completed') }}</option>
                <option value="lesson_completed">{{ t('admin.automations.triggers.lesson_completed') }}</option>
              </select>
            </div>
            <div>
              <label for="automations-delay-hours" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.sendAfter') }}</label>
              <div class="flex items-center gap-2">
                <input id="automations-delay-hours" v-model.number="form.delay_hours" type="number" min="0" step="1" class="athar-control" />
                <span class="text-xs text-quiet shrink-0">{{ t('admin.automations.hours') }}</span>
              </div>
            </div>
          </div>
          <p class="text-xs text-quiet -mt-3">{{ t('admin.automations.delayHint') }}</p>

          <div>
            <label for="automations-track-slug" class="block text-sm font-medium text-body mb-1.5">
              {{ trackRequired ? t('admin.common.track') : t('admin.automations.trackOptional') }}
              <span v-if="trackRequired" class="text-danger">*</span>
            </label>
            <select id="automations-track-slug" v-model="form.track_slug" class="athar-control">
              <option value="">{{ trackRequired ? t('admin.automations.selectTrack') : t('admin.automations.anyTrack') }}</option>
              <option v-for="tr in tracks" :key="tr.slug" :value="tr.slug">{{ tr.title }}</option>
            </select>
          </div>

          <label v-if="form.delay_hours > 0" class="flex min-h-11 items-center gap-2.5 cursor-pointer">
            <button type="button" role="switch" :aria-checked="form.recheck_condition" :aria-label="t('admin.automations.recheck')" @click="form.recheck_condition = !form.recheck_condition"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0"
              :class="form.recheck_condition ? 'bg-navy' : 'bg-field'">
              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="form.recheck_condition ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
            </button>
            <span class="text-sm text-body">{{ t('admin.automations.recheck') }}</span>
          </label>

          <label class="flex min-h-11 items-center gap-2.5 cursor-pointer">
            <button type="button" role="switch" :aria-checked="form.is_active" :aria-label="t('admin.common.active')" @click="form.is_active = !form.is_active"
              class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0"
              :class="form.is_active ? 'bg-navy' : 'bg-field'">
              <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                :class="form.is_active ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
            </button>
            <span class="text-sm text-body">{{ t('admin.common.active') }}</span>
          </label>

          <!-- Audience -->
          <div>
            <p class="text-sm font-medium text-body mb-1.5">{{ t('admin.automations.audience') }}</p>
            <div class="flex flex-wrap gap-2">
              <button v-for="[value, key] in AUDIENCES" :key="value" type="button" :aria-pressed="form.audience === value" @click="form.audience = value"
                class="min-h-11 text-sm font-medium px-3 rounded-lg border transition-colors"
                :class="form.audience === value ? 'border-navy bg-navy text-on-navy' : 'border-divider text-body hover:bg-page'">
                {{ t(key) }}
              </button>
            </div>

            <div v-if="form.audience === 'selected'" class="mt-3">
              <div v-if="form.allowed_user_ids.length" class="flex flex-wrap gap-1.5 mb-2">
                <span v-for="uid in form.allowed_user_ids" :key="uid"
                  class="inline-flex max-w-full items-center gap-1 text-xs bg-panel text-body rounded-full ps-3">
                  <span class="truncate">{{ userLabel(uid) }}</span>
                  <button type="button" :aria-label="t('admin.automations.removeUser')" @click="removeUser(uid)" class="w-11 h-11 shrink-0 rounded-full inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg">
                    <i class="pi pi-times" aria-hidden="true" />
                  </button>
                </span>
              </div>
              <div class="relative">
                <input :aria-label="t('admin.automations.searchUsers')" v-model="userSearch" @input="onUserSearch" type="text"
                  :placeholder="t('admin.automations.searchPlaceholder')" class="athar-control" />
                <div v-if="userResults.length"
                  class="absolute z-10 mt-1 w-full bg-card border border-divider rounded-[14px] shadow-lg max-h-56 overflow-y-auto">
                  <button v-for="u in userResults" :key="u.id" type="button" @click="addUser(u)"
                    class="min-h-11 w-full text-start px-4 py-2 text-sm hover:bg-page flex items-center justify-between gap-2"
                    :class="form.allowed_user_ids.includes(u.id) ? 'opacity-50 pointer-events-none' : ''">
                    <span class="truncate">
                      <span class="text-heading">{{ u.full_name || u.username }}</span>
                      <span class="text-quiet ms-1.5">{{ u.email }}</span>
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- The email, then what was sent -->
        <div class="space-y-5 lg:border-s lg:border-divider lg:ps-7">
          <div>
            <label for="automations-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.emailSubject') }}</label>
            <input id="automations-subject" v-model="form.subject" type="text" :placeholder="t('admin.automations.subjectPlaceholder')" class="athar-control" />
          </div>
          <div>
            <label for="automations-html-body" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.htmlBody') }}</label>
            <textarea id="automations-html-body" v-model="form.html_body" rows="10" spellcheck="false"
              :placeholder="`<p>${t('admin.automations.bodyPlaceholder')}</p>`"
              class="athar-control py-3 text-xs font-mono resize-y" />
          </div>

          <!-- Recent sends (audit trail) -->
          <div class="border-t border-divider pt-5">
            <p class="text-sm font-medium text-body mb-1.5">{{ t('admin.automations.recent') }}</p>
            <p v-if="!form.id" class="text-sm text-quiet">{{ t('admin.automations.saveFirst') }}</p>
            <p v-else-if="sends.length === 0" class="text-sm text-quiet">{{ t('admin.automations.noSends') }}</p>
            <div v-else class="divide-y divide-divider max-h-[32rem] overflow-y-auto">
              <div v-for="s in sends" :key="s.id" class="py-3 text-sm flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <p class="text-heading truncate">{{ s.user_email }}</p>
                  <p class="text-xs text-quiet">{{ formatDate(s.sent_at || s.scheduled_for || s.created_at) }}</p>
                  <p v-if="s.reason" class="text-xs text-danger truncate mt-0.5">{{ reasonLabel(s.reason) }}</p>
                </div>
                <span class="text-xs font-medium px-2 py-0.5 rounded-md shrink-0" :class="statusClass(s.status)">{{ statusLabel(s.status) }}</span>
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

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.automations.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t scope="global" keypath="admin.automations.deleteText" tag="p">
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
import { formatDateTime } from '@/utils/datetime'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const tracks = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const form = reactive({
  id: null, name: '', trigger_event: 'track_started', track_slug: '',
  delay_hours: 4, recheck_condition: true, subject: '', html_body: '',
  is_active: true, audience: 'all', allowed_user_ids: [],
})
const saving = ref(false)
const formError = ref('')

const sends = ref([])

const deleteTarget = ref(null)
const deleting = ref(false)

const userSearch = ref('')
const userResults = ref([])
const userCache = reactive({})
let userSearchTimer = null

const trackRequired = computed(() => form.trigger_event === 'track_started' || form.trigger_event === 'track_completed')

const AUDIENCES = [['all', 'admin.automations.allUsers'], ['selected', 'admin.automations.selectedUsers']]

const TRIGGERS = ['track_started', 'track_completed', 'lesson_completed']
function triggerLabel(key) { return TRIGGERS.includes(key) ? t(`admin.automations.triggers.${key}`) : key }

function scheduleLabel(w) {
  return [
    triggerLabel(w.trigger_event),
    w.track_slug,
    w.delay_hours ? t('admin.automations.after', { n: w.delay_hours }) : t('admin.automations.immediately'),
  ].filter(Boolean).join(' · ')
}

const STATUSES = ['scheduled', 'sending', 'sent', 'skipped', 'failed']
function statusLabel(s) { return STATUSES.includes(s) ? t(`admin.automations.statuses.${s}`) : s }

function userLabel(uid) {
  const u = userCache[uid]
  return u ? (u.email || u.username || uid) : '…'
}

function formatDate(iso) {
  return formatDateTime(iso, { year: undefined })
}

function statusClass(status) {
  if (status === 'sent') return 'bg-navy text-on-navy'
  if (status === 'scheduled') return 'bg-warn-bg text-warn'
  if (status === 'failed') return 'bg-danger-bg text-danger'
  return 'bg-panel text-quiet'
}

function reasonLabel(reason) {
  if (reason === 'audience') return t('admin.automations.errors.audience')
  return reason
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [workflows, trackList] = await Promise.all([adminApi.listWorkflows(), adminApi.listTracks()])
    items.value = workflows
    tracks.value = trackList
  } catch {
    error.value = t('admin.automations.errors.load')
  } finally {
    loading.value = false
  }
}

function resetForm() {
  Object.assign(form, {
    id: null, name: '', trigger_event: 'track_started', track_slug: '',
    delay_hours: 4, recheck_condition: true, subject: '', html_body: '',
    is_active: true, audience: 'all', allowed_user_ids: [],
  })
  sends.value = []
  userSearch.value = ''
  userResults.value = []
}

function startNew() {
  resetForm()
  formError.value = ''; editing.value = true
}

async function startEdit(row) {
  formError.value = ''; error.value = ''
  userSearch.value = ''; userResults.value = []
  try {
    const w = await adminApi.getWorkflow(row.id)
    Object.assign(form, {
      id: w.id, name: w.name, trigger_event: w.trigger_event, track_slug: w.track_slug,
      delay_hours: w.delay_hours, recheck_condition: w.recheck_condition,
      subject: w.subject, html_body: w.html_body, is_active: w.is_active,
      audience: w.audience, allowed_user_ids: [...(w.allowed_user_ids || [])],
    })
    editing.value = true
    loadSends()
    if (form.allowed_user_ids.length) {
      try {
        const users = await adminApi.resolveFeatureUsers(form.allowed_user_ids)
        users.forEach(u => { userCache[u.id] = u })
      } catch { /* labels just show as … */ }
    }
  } catch { error.value = t('admin.automations.errors.open') }
}

async function loadSends() {
  if (!form.id) return
  try {
    sends.value = await adminApi.getWorkflowSends(form.id)
  } catch { sends.value = [] }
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
  if (!form.allowed_user_ids.includes(u.id)) form.allowed_user_ids.push(u.id)
  userCache[u.id] = u
  userSearch.value = ''
  userResults.value = []
}
function removeUser(uid) {
  form.allowed_user_ids = form.allowed_user_ids.filter(id => id !== uid)
}

async function save() {
  formError.value = ''
  if (!form.name.trim()) { formError.value = t('admin.automations.errors.name'); return }
  if (trackRequired.value && !form.track_slug) { formError.value = t('admin.automations.errors.track'); return }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(),
      trigger_event: form.trigger_event,
      track_slug: form.track_slug,
      delay_hours: form.delay_hours || 0,
      recheck_condition: form.recheck_condition,
      subject: form.subject.trim(),
      html_body: form.html_body,
      is_active: form.is_active,
      audience: form.audience,
      allowed_user_ids: form.allowed_user_ids,
    }
    if (form.id) await adminApi.updateWorkflow(form.id, payload)
    else await adminApi.createWorkflow(payload)
    editing.value = false
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.name || e?.response?.data?.track_slug || e?.response?.data?.trigger_event || t('admin.automations.errors.save')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteWorkflow(deleteTarget.value.id)
    deleteTarget.value = null
    await load()
  } catch {
    error.value = t('admin.automations.errors.delete')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>
