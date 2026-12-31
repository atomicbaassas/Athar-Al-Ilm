<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.emailCampaigns.title')" :description="t('admin.emailCampaigns.description')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.emailCampaigns.new') }}
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.emailCampaigns.emptyTitle')"
        :description="t('admin.emailCampaigns.emptyText')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.emailCampaigns.create') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-x-auto shadow-sm">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
              <th class="px-5 py-3 text-start font-medium">{{ t('admin.common.name') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('admin.common.status') }}</th>
              <th class="px-4 py-3 text-start font-medium hidden sm:table-cell">{{ t('admin.emailCampaigns.segment') }}</th>
              <th class="px-4 py-3 text-end font-medium">{{ t('admin.emailCampaigns.sent') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in items" :key="c.id" class="border-b border-divider last:border-0 hover:bg-page transition-colors cursor-pointer" @click="startEdit(c)">
              <td class="px-5 py-3 font-medium text-heading">{{ c.name }}</td>
              <td class="px-4 py-3"><span class="text-xs font-semibold px-2 py-0.5 rounded-md" :class="statusClass(c.status)">{{ statusLabel(c.status) }}</span></td>
              <td class="px-4 py-3 text-quiet text-xs hidden sm:table-cell">{{ c.segment }}</td>
              <td class="px-4 py-3 text-end text-body font-semibold">{{ c.stats?.sent ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? t('admin.emailCampaigns.edit') : t('admin.emailCampaigns.new')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.common.saved') }} ✓</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <!-- Pause / Resume -->
          <button v-if="form.id && form.status === 'scheduled'" type="button" :disabled="pausing" @click="doPause"
            class="athar-btn-secondary border-warn/40 text-warn hover:border-warn/40 hover:text-warn disabled:opacity-60">
            {{ pausing ? '…' : t('admin.emailCampaigns.pause') }}
          </button>
          <button v-if="form.id && form.status === 'paused'" type="button" :disabled="pausing" @click="doPause"
            class="athar-btn-secondary border-divider text-heading hover:border-divider hover:text-heading disabled:opacity-60">
            {{ pausing ? '…' : t('admin.emailCampaigns.resume') }}
          </button>
          <!-- Delete -->
          <button v-if="form.id && !isActive" type="button" @click="confirmDelete = true"
            class="athar-btn-secondary border-danger/40 text-danger hover:border-danger/40 hover:text-danger">
            {{ t('admin.common.delete') }}
          </button>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">{{ t('admin.common.cancel') }}</button>
          <button v-if="!isSent" :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? t('admin.common.saving') : (form.id ? t('admin.emailCampaigns.saveDraft') : t('admin.emailCampaigns.createDraft')) }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Content -->
        <div class="lg:col-span-2 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.name') }} <span class="text-danger">*</span></label>
              <input id="emailcampaigns-name" v-model="form.name" :disabled="isSent" type="text" :placeholder="t('admin.emailCampaigns.namePlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11" />
            </div>
            <div>
              <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.startFromTemplate') }}</label>
              <select :disabled="isSent" :aria-label="t('admin.emailCampaigns.startFromTemplateAria')" @change="applyTemplate($event.target.value)"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11">
                <option value="">{{ t('admin.emailCampaigns.noTemplate') }}</option>
                <option v-for="tpl in templates" :key="tpl.id" :value="tpl.id">{{ tpl.name }}</option>
              </select>
            </div>
            <div>
              <label for="emailcampaigns-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.subject') }}</label>
              <input id="emailcampaigns-subject" v-model="form.subject" :disabled="isSent" type="text"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11" />
            </div>
            <div>
              <label for="emailcampaigns-html-body" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.htmlBody') }}</label>
              <textarea id="emailcampaigns-html-body" v-model="form.html_body" :disabled="isSent" rows="14" spellcheck="false" dir="ltr"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 resize-y disabled:bg-page" />
            </div>
          </div>
        </div>

        <!-- Settings -->
        <div class="lg:col-span-1 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-segment" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.recipients') }}</label>
              <select id="emailcampaigns-segment" v-model="form.segment" :disabled="isSent" @change="previewCount"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11">
                <option v-for="s in segments" :key="s.key" :value="s.key">{{ s.label || t('admin.emailCampaigns.allUsers') }}</option>
              </select>
              <p class="text-xs text-quiet mt-1">
                <span v-if="recipientCount !== null">{{ t('admin.emailCampaigns.recipientCount', { n: recipientCount }) }}</span>
                <span v-else>{{ t('admin.emailCampaigns.selectToPreview') }}</span>
              </p>
            </div>

            <div>
              <p class="text-sm font-medium text-body mb-1.5">{{ t('admin.common.status') }}</p>
              <span class="text-xs font-semibold px-2 py-0.5 rounded-md" :class="statusClass(form.status)">{{ statusLabel(form.status) }}</span>
            </div>

            <div v-if="form.stats && (form.stats.total != null)" class="pt-3 border-t border-divider text-xs text-quiet space-y-1">
              <i18n-t keypath="admin.emailCampaigns.statSent" tag="p">
                <template #n><span class="font-semibold text-heading">{{ form.stats.sent }}</span></template>
              </i18n-t>
              <i18n-t keypath="admin.emailCampaigns.statFailed" tag="p">
                <template #n><span class="font-semibold text-heading">{{ form.stats.failed }}</span></template>
              </i18n-t>
              <i18n-t keypath="admin.emailCampaigns.statTotal" tag="p">
                <template #n><span class="font-semibold text-heading">{{ form.stats.total }}</span></template>
              </i18n-t>
            </div>
          </div>

          <!-- Test send -->
          <div v-if="form.id && !isSent" class="athar-card space-y-3">
            <p class="text-sm font-medium text-body">{{ t('admin.emailCampaigns.sendTest') }}</p>
            <div class="flex gap-2">
              <input :aria-label="t('admin.emailCampaigns.sendTestTo')" v-model="testEmail" type="email" dir="ltr" :placeholder="t('admin.emailCampaigns.emailPlaceholder')"
                class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <button :disabled="testing || !testEmail" @click="doTest"
                class="bg-panel hover:bg-divider disabled:opacity-50 text-body text-sm font-medium px-3 py-2 rounded-xl transition-colors min-h-11">
                {{ testing ? '…' : t('admin.emailCampaigns.send') }}
              </button>
            </div>
            <p v-if="testMsg" class="text-xs text-heading">{{ testMsg }}</p>
          </div>

          <!-- Send / schedule -->
          <div v-if="form.id && !isSent" class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-scheduled-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailCampaigns.schedule') }}</label>
              <input id="emailcampaigns-scheduled-at" v-model="form.scheduled_at" type="datetime-local"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <button :disabled="sending" @click="confirmSend = true"
              class="w-full bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors min-h-11">
              {{ form.scheduled_at ? t('admin.emailCampaigns.scheduleSend') : t('admin.emailCampaigns.sendNow') }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Delete confirmation -->
    <div v-if="confirmDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="confirmDelete = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.emailCampaigns.deleteTitle') }}</h3>
        <i18n-t keypath="admin.emailCampaigns.deleteBody" tag="p" class="text-sm text-quiet mb-5">
          <template #name><strong>{{ form.name }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="confirmDelete = false" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deleting ? t('admin.common.deleting') : t('admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Send confirmation -->
    <div v-if="confirmSend" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="confirmSend = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ form.scheduled_at ? t('admin.emailCampaigns.confirmSchedule') : t('admin.emailCampaigns.confirmSendNow') }}</h3>
        <i18n-t keypath="admin.emailCampaigns.confirmBody" tag="p" class="text-sm text-quiet mb-5">
          <template #n><strong>{{ recipientCount ?? '…' }}</strong></template>
          <template #segment><strong>{{ form.segment }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="confirmSend = false" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="sending" @click="doSend" class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ sending ? t('admin.emailCampaigns.working') : (form.scheduled_at ? t('admin.emailCampaigns.scheduleButton') : t('admin.emailCampaigns.sendNow')) }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'

const { t, te } = useI18n()
const items = ref([])
const templates = ref([])
const segments = ref([{ key: 'all_users' }])
const loading = ref(true)
const error = ref('')

const editing = ref(null)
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
const confirmDelete = ref(false)
const deleting = ref(false)
let pollTimer = null

const isSent = computed(() => ['sending', 'sent'].includes(form.status))
const isActive = computed(() => ['sending', 'sent'].includes(form.status))

function statusClass(s) {
  return {
    draft: 'bg-panel text-quiet',
    scheduled: 'bg-warn-bg text-warn',
    paused: 'bg-warn-bg text-warn',
    sending: 'bg-panel text-heading',
    sent: 'bg-navy text-on-navy',
    failed: 'bg-danger-bg text-danger',
  }[s] || 'bg-panel text-quiet'
}

function statusLabel(s) {
  const key = `admin.emailCampaigns.status.${s}`
  return te(key) ? t(key) : s
}

function toLocalInput(iso) { return iso ? String(iso).slice(0, 16) : '' }

async function load() {
  loading.value = true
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
    await adminApi.deleteEmailCampaign(form.id)
    confirmDelete.value = false
    editing.value = null
    await load()
  } catch {
    formError.value = t('admin.emailCampaigns.deleteError')
    confirmDelete.value = false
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
