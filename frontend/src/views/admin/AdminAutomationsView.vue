<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.automations.title')" :description="t('admin.automations.subtitle')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.automations.new') }}
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.automations.emptyTitle')"
        :description="t('admin.automations.emptyText')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.automations.create') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-hidden shadow-sm divide-y divide-divider">
        <button v-for="w in items" :key="w.id" @click="startEdit(w)"
          class="w-full text-start px-5 py-4 hover:bg-page transition-colors flex items-center justify-between gap-4">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <p class="font-medium text-heading truncate">{{ w.name }}</p>
              <span class="text-xs font-medium px-2 py-0.5 rounded-md" :class="w.is_active ? 'bg-navy text-on-navy' : 'bg-panel text-quiet'">
                {{ w.is_active ? t('admin.common.active') : t('admin.automations.paused') }}
              </span>
            </div>
            <p class="text-xs text-quiet truncate mt-0.5">
              {{ triggerLabel(w.trigger_event) }}<template v-if="w.track_slug"> · {{ w.track_slug }}</template>
              <template v-if="w.delay_hours">· {{ t('admin.automations.after', { n: w.delay_hours }) }}</template>
              <template v-else> · {{ t('admin.automations.immediately') }}</template>
            </p>
          </div>
          <svg class="w-4 h-4 text-quiet shrink-0 icon-dir" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? t('admin.automations.edit') : t('admin.automations.new')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.automations.savedMark') }}</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <button v-if="form.id" type="button" @click="deleteTarget = { id: form.id, name: form.name }"
            class="min-h-11 px-3 text-sm font-semibold text-danger transition-colors">{{ t('admin.common.delete') }}</button>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? t('admin.common.saving') : (form.id ? t('admin.common.save') : t('admin.common.create')) }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="automations-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
              <input id="automations-name" v-model="form.name" type="text" :placeholder="t('admin.automations.namePlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="automations-trigger-event" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.trigger') }}</label>
                <select id="automations-trigger-event" v-model="form.trigger_event" class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
                  <option value="track_started">{{ t('admin.automations.triggerStartedUnfinished') }}</option>
                  <option value="track_completed">{{ t('admin.automations.triggers.track_completed') }}</option>
                  <option value="lesson_completed">{{ t('admin.automations.triggers.lesson_completed') }}</option>
                </select>
              </div>
              <div>
                <label for="automations-delay-hours" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.sendAfter') }}</label>
                <div class="flex items-center gap-2">
                  <input id="automations-delay-hours" v-model.number="form.delay_hours" type="number" min="0" step="1"
                    class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
                  <span class="text-xs text-quiet shrink-0">{{ t('admin.automations.hours') }}</span>
                </div>
              </div>
            </div>
            <p class="text-xs text-quiet -mt-2">{{ t('admin.automations.delayHint') }}</p>

            <div>
              <label for="automations-track-slug" class="block text-sm font-medium text-body mb-1.5">
                {{ trackRequired ? t('admin.common.track') : t('admin.automations.trackOptional') }}
                <span v-if="trackRequired" class="text-danger">*</span>
              </label>
              <select id="automations-track-slug" v-model="form.track_slug" class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
                <option value="">{{ trackRequired ? t('admin.automations.selectTrack') : t('admin.automations.anyTrack') }}</option>
                <option v-for="t in tracks" :key="t.slug" :value="t.slug">{{ t.title }}</option>
              </select>
            </div>

            <label v-if="form.delay_hours > 0" class="flex items-center gap-2.5 cursor-pointer">
              <button type="button" role="switch" :aria-checked="form.recheck_condition" :aria-label="t('admin.automations.recheck')" @click="form.recheck_condition = !form.recheck_condition"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0"
                :class="form.recheck_condition ? 'bg-navy' : 'bg-field'">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  :class="form.recheck_condition ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
              </button>
              <span class="text-sm text-body">{{ t('admin.automations.recheck') }}</span>
            </label>

            <label class="flex items-center gap-2.5 cursor-pointer">
              <button type="button" role="switch" :aria-checked="form.is_active" :aria-label="t('admin.common.active')" @click="form.is_active = !form.is_active"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors shrink-0"
                :class="form.is_active ? 'bg-navy' : 'bg-field'">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  :class="form.is_active ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
              </button>
              <span class="text-sm text-body">{{ t('admin.common.active') }}</span>
            </label>
          </div>

          <div class="athar-card space-y-3">
            <div>
              <label for="automations-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.emailSubject') }}</label>
              <input id="automations-subject" v-model="form.subject" type="text" :placeholder="t('admin.automations.subjectPlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="automations-html-body" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.automations.htmlBody') }}</label>
              <textarea id="automations-html-body" v-model="form.html_body" rows="10" spellcheck="false"
                :placeholder="`<p>${t('admin.automations.bodyPlaceholder')}</p>`"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 resize-y" />
            </div>
          </div>

          <!-- Audience -->
          <div class="athar-card">
            <p class="text-xs font-medium text-quiet mb-2">{{ t('admin.automations.audience') }}</p>
            <div class="flex gap-2">
              <button type="button" @click="form.audience = 'all'"
                class="min-h-11 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
                :class="form.audience === 'all' ? 'border-navy bg-navy/5 text-navy' : 'border-divider text-quiet hover:bg-page'">
                {{ t('admin.automations.allUsers') }}
              </button>
              <button type="button" @click="form.audience = 'selected'"
                class="min-h-11 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors"
                :class="form.audience === 'selected' ? 'border-navy bg-navy/5 text-navy' : 'border-divider text-quiet hover:bg-page'">
                {{ t('admin.automations.selectedUsers') }}
              </button>
            </div>

            <div v-if="form.audience === 'selected'" class="mt-3">
              <div v-if="form.allowed_user_ids.length" class="flex flex-wrap gap-1.5 mb-2">
                <span v-for="uid in form.allowed_user_ids" :key="uid"
                  class="inline-flex items-center gap-1.5 text-xs bg-panel text-body rounded-full ps-2.5 pe-1 py-1">
                  {{ userLabel(uid) }}
                  <button :aria-label="t('admin.automations.removeUser')" @click="removeUser(uid)" class="w-4 h-4 rounded-full inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg">
                    <svg class="w-3 h-3" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>
                  </button>
                </span>
              </div>
              <div class="relative">
                <input :aria-label="t('admin.automations.searchUsers')" v-model="userSearch" @input="onUserSearch" type="text"
                  :placeholder="t('admin.automations.searchPlaceholder')"
                  class="w-full border border-divider rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
                <div v-if="userResults.length"
                  class="absolute z-10 mt-1 w-full bg-white border border-divider rounded-xl shadow-lg max-h-56 overflow-y-auto">
                  <button v-for="u in userResults" :key="u.id" @click="addUser(u)"
                    class="w-full text-start px-4 py-2 text-sm hover:bg-page flex items-center justify-between gap-2"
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

        <!-- Recent sends (audit trail) -->
        <div class="space-y-2">
          <p class="text-sm font-medium text-body">{{ t('admin.automations.recent') }}</p>
          <div v-if="!form.id" class="bg-white border border-divider rounded-2xl p-6 text-sm text-quiet text-center">
            {{ t('admin.automations.saveFirst') }}
          </div>
          <div v-else-if="sends.length === 0" class="bg-white border border-divider rounded-2xl p-6 text-sm text-quiet text-center">
            {{ t('admin.automations.noSends') }}
          </div>
          <div v-else class="bg-white border border-divider rounded-2xl shadow-sm divide-y divide-divider max-h-[32rem] overflow-y-auto">
            <div v-for="s in sends" :key="s.id" class="px-4 py-3 text-sm flex items-center justify-between gap-3">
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
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.automations.deleteTitle') }}</h3>
        <i18n-t keypath="admin.automations.deleteText" tag="p" class="text-sm text-quiet mb-5">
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
import { formatDateTime } from '@/utils/datetime'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const tracks = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(null)
const form = reactive({
  id: null, name: '', trigger_event: 'track_started', track_slug: '',
  delay_hours: 4, recheck_condition: true, subject: '', html_body: '',
  is_active: true, audience: 'all', allowed_user_ids: [],
})
const saving = ref(false)
const saved = ref(false)
const formError = ref('')

const sends = ref([])

const deleteTarget = ref(null)
const deleting = ref(false)

const userSearch = ref('')
const userResults = ref([])
const userCache = reactive({})
let userSearchTimer = null

const trackRequired = computed(() => form.trigger_event === 'track_started' || form.trigger_event === 'track_completed')

const TRIGGERS = ['track_started', 'track_completed', 'lesson_completed']
function triggerLabel(key) { return TRIGGERS.includes(key) ? t(`admin.automations.triggers.${key}`) : key }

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
}

function startNew() {
  resetForm()
  formError.value = ''; saved.value = false; editing.value = true
}

async function startEdit(row) {
  formError.value = ''; saved.value = false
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
    const w = form.id
      ? await adminApi.updateWorkflow(form.id, payload)
      : await adminApi.createWorkflow(payload)
    form.id = w.id
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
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
    if (form.id === deleteTarget.value.id) editing.value = null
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
