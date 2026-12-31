<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.emailCampaigns.title')" :description="t('admin.emailCampaigns.description')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.emailCampaigns.new') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.emailCampaigns.emptyTitle')"
      :empty-text="t('admin.emailCampaigns.emptyText')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.emailCampaigns.create') }}</button>
      </template>
      <AdminRow v-for="c in items" :key="c.id" :title="c.name" :subtitle="`${c.segment} · ${t('admin.emailCampaigns.statSent', { n: c.stats?.sent ?? '—' })}`" @open="startEdit(c)">
        <template #badges>
          <AdminPill :tone="statusTone(c.status)">{{ statusLabel(c.status) }}</AdminPill>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(c)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem v-if="!['sending', 'sent'].includes(c.status)" icon="pi-trash" danger @click="deleteTarget = c">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <AppDialog
      v-if="editing"
      ref="dialog"
      size="xl"
      :title="form.id ? t('admin.emailCampaigns.edit') : t('admin.emailCampaigns.new')"
      :close-label="t('admin.common.close')"
      :guard="guard"
      @close="editing = false"
    >
      <template #status>
        <span v-if="saved" role="status" class="text-sm font-medium text-heading">{{ t('admin.common.saved') }}</span>
      </template>

      <div class="grid grid-cols-1 gap-7 lg:grid-cols-3">
        <!-- Content -->
        <div class="space-y-5 lg:col-span-2">
          <div>
            <label for="emailcampaigns-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.name') }} <span class="text-danger">*</span></label>
            <input id="emailcampaigns-name" v-model="form.name" :disabled="isSent" type="text" :placeholder="t('admin.emailCampaigns.namePlaceholder')" class="athar-control disabled:bg-page" />
          </div>
          <div>
            <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.startFromTemplate') }}</label>
            <select :disabled="isSent" :aria-label="t('admin.emailCampaigns.startFromTemplateAria')" @change="applyTemplate($event.target.value)" class="athar-control disabled:bg-page">
              <option value="">{{ t('admin.emailCampaigns.noTemplate') }}</option>
              <option v-for="tpl in templates" :key="tpl.id" :value="tpl.id">{{ tpl.name }}</option>
            </select>
          </div>
          <div>
            <label for="emailcampaigns-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.subject') }}</label>
            <input id="emailcampaigns-subject" v-model="form.subject" :disabled="isSent" type="text" class="athar-control disabled:bg-page" />
          </div>
          <div>
            <label for="emailcampaigns-html-body" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.htmlBody') }}</label>
            <textarea id="emailcampaigns-html-body" v-model="form.html_body" :disabled="isSent" rows="14" spellcheck="false" dir="ltr"
              class="athar-control py-3 font-mono text-xs resize-y disabled:bg-page" />
          </div>
        </div>

        <!-- Settings -->
        <div class="space-y-5 lg:border-s lg:border-divider lg:ps-7">
          <div>
            <label for="emailcampaigns-segment" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.recipients') }}</label>
            <select id="emailcampaigns-segment" v-model="form.segment" :disabled="isSent" @change="previewCount" class="athar-control disabled:bg-page">
              <option v-for="s in segments" :key="s.key" :value="s.key">{{ s.label || t('admin.emailCampaigns.allUsers') }}</option>
            </select>
            <p class="text-xs text-quiet mt-1">
              <span v-if="recipientCount !== null">{{ t('admin.emailCampaigns.recipientCount', { n: recipientCount }) }}</span>
              <span v-else>{{ t('admin.emailCampaigns.selectToPreview') }}</span>
            </p>
          </div>

          <div>
            <p class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.status') }}</p>
            <AdminPill :tone="statusTone(form.status)">{{ statusLabel(form.status) }}</AdminPill>
          </div>

          <div v-if="form.stats && (form.stats.total != null)" class="pt-3 border-t border-divider text-xs text-quiet space-y-1">
            <i18n-t keypath="admin.emailCampaigns.statSent" tag="p" scope="global">
              <template #n><span class="font-semibold text-heading">{{ form.stats.sent }}</span></template>
            </i18n-t>
            <i18n-t keypath="admin.emailCampaigns.statFailed" tag="p" scope="global">
              <template #n><span class="font-semibold text-heading">{{ form.stats.failed }}</span></template>
            </i18n-t>
            <i18n-t keypath="admin.emailCampaigns.statTotal" tag="p" scope="global">
              <template #n><span class="font-semibold text-heading">{{ form.stats.total }}</span></template>
            </i18n-t>
          </div>

          <template v-if="form.id && !isSent">
            <!-- Test send -->
            <div class="space-y-1.5 border-t border-divider pt-5">
              <p class="text-sm font-medium text-body">{{ t('admin.emailCampaigns.sendTest') }}</p>
              <div class="flex gap-2">
                <input :aria-label="t('admin.emailCampaigns.sendTestTo')" v-model="testEmail" type="email" dir="ltr" :placeholder="t('admin.emailCampaigns.emailPlaceholder')" class="athar-control min-w-0 flex-1" />
                <button type="button" :disabled="testing || !testEmail" @click="doTest" class="athar-btn-secondary">
                  {{ testing ? '…' : t('admin.emailCampaigns.send') }}
                </button>
              </div>
              <p v-if="testMsg" class="text-xs text-heading">{{ testMsg }}</p>
            </div>

            <!-- Send / schedule -->
            <div class="space-y-3 border-t border-divider pt-5">
              <div>
                <label for="emailcampaigns-scheduled-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.schedule') }}</label>
                <input id="emailcampaigns-scheduled-at" v-model="form.scheduled_at" type="datetime-local" class="athar-control" />
              </div>
              <button type="button" :disabled="sending" @click="confirmSend = true" class="athar-btn-secondary w-full">
                {{ form.scheduled_at ? t('admin.emailCampaigns.scheduleSend') : t('admin.emailCampaigns.sendNow') }}
              </button>
            </div>
          </template>
        </div>
      </div>

      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button v-if="form.id && ['scheduled', 'paused'].includes(form.status)" type="button" :disabled="pausing" @click="doPause" class="athar-btn-secondary">
          {{ pausing ? '…' : t(form.status === 'paused' ? 'admin.emailCampaigns.resume' : 'admin.emailCampaigns.pause') }}
        </button>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button v-if="!isSent" type="button" :disabled="saving" @click="save" class="athar-btn-primary">
          {{ saving ? t('admin.common.saving') : (form.id ? t('admin.emailCampaigns.saveDraft') : t('admin.emailCampaigns.createDraft')) }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.emailCampaigns.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.emailCampaigns.deleteBody" tag="p" scope="global">
        <template #name><strong>{{ deleteTarget.name }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

    <!-- Send confirmation: after the form dialog, so it opens on top of it. -->
    <AppDialog
      v-if="confirmSend"
      :title="form.scheduled_at ? t('admin.emailCampaigns.confirmSchedule') : t('admin.emailCampaigns.confirmSendNow')"
      :close-label="t('admin.common.close')"
      @close="confirmSend = false"
    >
      <i18n-t keypath="admin.emailCampaigns.confirmBody" tag="p" scope="global">
        <template #n><strong>{{ recipientCount ?? '…' }}</strong></template>
        <template #segment><strong>{{ form.segment }}</strong></template>
      </i18n-t>
      <template #actions>
        <button type="button" class="athar-btn-secondary" @click="confirmSend = false">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="sending" @click="doSend">
          {{ sending ? t('admin.emailCampaigns.working') : (form.scheduled_at ? t('admin.emailCampaigns.scheduleButton') : t('admin.emailCampaigns.sendNow')) }}
        </button>
      </template>
    </AppDialog>

  </PageShell>
</template>

<script setup>
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import AppDialog from '@/components/common/AppDialog.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'

const { t, te } = useI18n()
const items = ref([])
const templates = ref([])
const segments = ref([{ key: 'all_users' }])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const dialog = ref(null)
const form = reactive({ id: null, name: '', subject: '', html_body: '', segment: 'all_users', status: 'draft', scheduled_at: '', stats: null })
const saving = ref(false)
const saved = ref(false)
const formError = ref('')
const recipientCount = ref(null)

const testEmail = ref('')
const testing = ref(false)
const testMsg = ref('')

const confirmSend = ref(false)
const sending = ref(false)
const pausing = ref(false)
const deleteTarget = ref(null)
const deleting = ref(false)
let pollTimer = null

const isSent = computed(() => ['sending', 'sent'].includes(form.status))
const isActive = computed(() => ['sending', 'sent'].includes(form.status))

// Only the fields Save writes: status, stats and schedule change by themselves.
const guard = computed(() => ({ name: form.name, subject: form.subject, html_body: form.html_body, segment: form.segment }))

function statusTone(s) {
  if (s === 'sent' || s === 'sending') return 'on'
  return s === 'draft' ? 'off' : 'note'
}

function statusLabel(s) {
  const key = `admin.emailCampaigns.status.${s}`
  return te(key) ? t(key) : s
}

function toLocalInput(iso) { return iso ? String(iso).slice(0, 16) : '' }

async function load() {
  loading.value = true
  error.value = ''
  try {
    items.value = await adminApi.listEmailCampaigns()
  } catch {
    error.value = t('admin.emailCampaigns.loadError')
  } finally {
    loading.value = false
  }
}

async function loadAux() {
  try { templates.value = await adminApi.listEmailTemplates() } catch { templates.value = [] }
  try { segments.value = await adminApi.listEmailSegments() } catch { /* keep default */ }
}

function resetForm() {
  Object.assign(form, { id: null, name: '', subject: '', html_body: '', segment: 'all_users', status: 'draft', scheduled_at: '', stats: null })
  formError.value = ''; saved.value = false; recipientCount.value = null; testMsg.value = ''
}

function startNew() { resetForm(); editing.value = true; previewCount() }

async function startEdit(row) {
  resetForm()
  error.value = ''
  try {
    const c = await adminApi.getEmailCampaign(row.id)
    Object.assign(form, {
      id: c.id, name: c.name, subject: c.subject, html_body: c.html_body,
      segment: c.segment, status: c.status, scheduled_at: toLocalInput(c.scheduled_at), stats: c.stats || null,
    })
    editing.value = true
    previewCount()
    if (form.status === 'sending') startPolling()
  } catch { error.value = t('admin.emailCampaigns.openError') }
}

function applyTemplate(id) {
  const tpl = templates.value.find(x => x.id === id)
  if (!tpl) return
  // Fetch full body (list rows don't include html_body).
  adminApi.getEmailTemplate(id).then(full => {
    if (!form.subject) form.subject = full.subject || ''
    form.html_body = full.html_body || form.html_body
  }).catch(() => {})
}

async function previewCount() {
  recipientCount.value = null
  try {
    const res = await adminApi.previewEmailSegment(form.segment)
    recipientCount.value = res.count
  } catch { recipientCount.value = null }
}

async function save() {
  formError.value = ''
  if (!form.name.trim()) { formError.value = t('admin.emailCampaigns.nameRequired'); return }
  saving.value = true
  try {
    const payload = { name: form.name.trim(), subject: form.subject.trim(), html_body: form.html_body, segment: form.segment }
    const c = form.id
      ? await adminApi.updateEmailCampaign(form.id, payload)
      : await adminApi.createEmailCampaign(payload)
    Object.assign(form, { id: c.id, status: c.status, stats: c.stats || null })
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await nextTick()
    dialog.value?.markClean()
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.detail || e?.response?.data?.name || t('admin.emailCampaigns.saveError')
  } finally {
    saving.value = false
  }
}

async function doTest() {
  testing.value = true; testMsg.value = ''
  try {
    await adminApi.testEmailCampaign(form.id, testEmail.value.trim())
    testMsg.value = t('admin.emailCampaigns.testSent')
  } catch (e) { testMsg.value = ''; formError.value = e?.response?.data?.detail || t('admin.emailCampaigns.testError') }
  finally { testing.value = false }
}

async function doSend() {
  sending.value = true
  try {
    const payload = form.scheduled_at ? { scheduled_at: form.scheduled_at } : {}
    const res = await adminApi.sendEmailCampaign(form.id, payload)
    confirmSend.value = false
    form.status = res.scheduled ? 'scheduled' : 'sending'
    if (form.status === 'sending') startPolling()
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.detail || t('admin.emailCampaigns.sendError')
    confirmSend.value = false
  } finally {
    sending.value = false
  }
}

async function doPause() {
  pausing.value = true; formError.value = ''
  try {
    const c = await adminApi.pauseEmailCampaign(form.id)
    form.status = c.status
    form.scheduled_at = toLocalInput(c.scheduled_at)
    if (c.info) formError.value = c.info
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.detail || t('admin.emailCampaigns.pauseError')
  } finally {
    pausing.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteEmailCampaign(deleteTarget.value.id)
    deleteTarget.value = null
    await load()
  } catch {
    error.value = t('admin.emailCampaigns.deleteError')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

function startPolling() {
  stopPolling()
  pollTimer = setInterval(async () => {
    if (!form.id) return
    try {
      const c = await adminApi.getEmailCampaign(form.id)
      form.status = c.status; form.stats = c.stats || null
      if (c.status !== 'sending') { stopPolling(); await load() }
    } catch { /* ignore */ }
  }, 3000)
}
function stopPolling() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null } }

onMounted(async () => { await load(); await loadAux() })
onUnmounted(stopPolling)
</script>
