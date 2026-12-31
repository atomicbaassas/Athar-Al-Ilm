<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader title="Email Campaigns" description="Send an email to a segment of your audience.">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            New campaign
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        title="No campaigns yet"
        description="Create a campaign to email learners."
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            Create campaign
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-x-auto shadow-sm">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
              <th class="px-5 py-3 text-start font-medium">Name</th>
              <th class="px-4 py-3 text-start font-medium">Status</th>
              <th class="px-4 py-3 text-start font-medium hidden sm:table-cell">Segment</th>
              <th class="px-4 py-3 text-end font-medium">Sent</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in items" :key="c.id" class="border-b border-divider last:border-0 hover:bg-page transition-colors cursor-pointer" @click="startEdit(c)">
              <td class="px-5 py-3 font-medium text-heading">{{ c.name }}</td>
              <td class="px-4 py-3"><span class="text-xs font-semibold px-2 py-0.5 rounded-md" :class="statusClass(c.status)">{{ c.status }}</span></td>
              <td class="px-4 py-3 text-quiet text-xs hidden sm:table-cell">{{ c.segment }}</td>
              <td class="px-4 py-3 text-end text-body font-semibold">{{ c.stats?.sent ?? '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? 'Edit campaign' : 'New campaign'">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">Saved ✓</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <!-- Pause / Resume -->
          <button v-if="form.id && form.status === 'scheduled'" type="button" :disabled="pausing" @click="doPause"
            class="athar-btn-secondary border-warn/40 text-warn hover:border-warn/40 hover:text-warn disabled:opacity-60">
            {{ pausing ? '…' : 'Pause' }}
          </button>
          <button v-if="form.id && form.status === 'paused'" type="button" :disabled="pausing" @click="doPause"
            class="athar-btn-secondary border-divider text-heading hover:border-divider hover:text-heading disabled:opacity-60">
            {{ pausing ? '…' : 'Resume' }}
          </button>
          <!-- Delete -->
          <button v-if="form.id && !isActive" type="button" @click="confirmDelete = true"
            class="athar-btn-secondary border-danger/40 text-danger hover:border-danger/40 hover:text-danger">
            Delete
          </button>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">Cancel</button>
          <button v-if="!isSent" :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? 'Saving…' : (form.id ? 'Save draft' : 'Create draft') }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Content -->
        <div class="lg:col-span-2 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-name" class="block text-sm font-medium text-body mb-1.5">Campaign name <span class="text-danger">*</span></label>
              <input id="emailcampaigns-name" v-model="form.name" :disabled="isSent" type="text" placeholder="Internal name"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11" />
            </div>
            <div>
              <label class="block text-sm font-medium text-body mb-1.5">Start from template</label>
              <select :disabled="isSent" aria-label="Start from a template" @change="applyTemplate($event.target.value)"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11">
                <option value="">— None —</option>
                <option v-for="t in templates" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>
            <div>
              <label for="emailcampaigns-subject" class="block text-sm font-medium text-body mb-1.5">Subject</label>
              <input id="emailcampaigns-subject" v-model="form.subject" :disabled="isSent" type="text"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11" />
            </div>
            <div>
              <label for="emailcampaigns-html-body" class="block text-sm font-medium text-body mb-1.5">HTML body</label>
              <textarea id="emailcampaigns-html-body" v-model="form.html_body" :disabled="isSent" rows="14" spellcheck="false"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 resize-y disabled:bg-page" />
            </div>
          </div>
        </div>

        <!-- Settings -->
        <div class="lg:col-span-1 space-y-4">
          <div class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-segment" class="block text-sm font-medium text-body mb-1.5">Recipients</label>
              <select id="emailcampaigns-segment" v-model="form.segment" :disabled="isSent" @change="previewCount"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-navy/40 disabled:bg-page min-h-11">
                <option v-for="s in segments" :key="s.key" :value="s.key">{{ s.label }}</option>
              </select>
              <p class="text-xs text-quiet mt-1">
                <span v-if="recipientCount !== null">{{ recipientCount }} recipient(s) after removing unsubscribes.</span>
                <span v-else>Select to preview the count.</span>
              </p>
            </div>

            <div>
              <p class="text-sm font-medium text-body mb-1.5">Status</p>
              <span class="text-xs font-semibold px-2 py-0.5 rounded-md" :class="statusClass(form.status)">{{ form.status }}</span>
            </div>

            <div v-if="form.stats && (form.stats.total != null)" class="pt-3 border-t border-divider text-xs text-quiet space-y-1">
              <p>Sent: <span class="font-semibold text-heading">{{ form.stats.sent }}</span></p>
              <p>Failed: <span class="font-semibold text-heading">{{ form.stats.failed }}</span></p>
              <p>Total: <span class="font-semibold text-heading">{{ form.stats.total }}</span></p>
            </div>
          </div>

          <!-- Test send -->
          <div v-if="form.id && !isSent" class="athar-card space-y-3">
            <p class="text-sm font-medium text-body">Send a test</p>
            <div class="flex gap-2">
              <input aria-label="Send a test to" v-model="testEmail" type="email" placeholder="Enter your email"
                class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <button :disabled="testing || !testEmail" @click="doTest"
                class="bg-panel hover:bg-divider disabled:opacity-50 text-body text-sm font-medium px-3 py-2 rounded-xl transition-colors min-h-11">
                {{ testing ? '…' : 'Send' }}
              </button>
            </div>
            <p v-if="testMsg" class="text-xs text-heading">{{ testMsg }}</p>
          </div>

          <!-- Send / schedule -->
          <div v-if="form.id && !isSent" class="athar-card space-y-3">
            <div>
              <label for="emailcampaigns-scheduled-at" class="block text-sm font-medium text-body mb-1.5">Schedule (optional, UTC)</label>
              <input id="emailcampaigns-scheduled-at" v-model="form.scheduled_at" type="datetime-local"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <button :disabled="sending" @click="confirmSend = true"
              class="w-full bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors min-h-11">
              {{ form.scheduled_at ? 'Schedule send' : 'Send now' }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Delete confirmation -->
    <div v-if="confirmDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="confirmDelete = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">Delete this campaign?</h3>
        <p class="text-sm text-quiet mb-5">
          <strong>{{ form.name }}</strong> will be permanently deleted. This cannot be undone.
        </p>
        <div class="flex gap-3">
          <button @click="confirmDelete = false" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">Cancel</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deleting ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Send confirmation -->
    <div v-if="confirmSend" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="confirmSend = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ form.scheduled_at ? 'Schedule this campaign?' : 'Send this campaign now?' }}</h3>
        <p class="text-sm text-quiet mb-5">
          It will go to <strong>{{ recipientCount ?? '…' }}</strong> recipient(s) in the
          <strong>{{ form.segment }}</strong> segment. This can't be undone.
        </p>
        <div class="flex gap-3">
          <button @click="confirmSend = false" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">Cancel</button>
          <button :disabled="sending" @click="doSend" class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ sending ? 'Working…' : (form.scheduled_at ? 'Schedule' : 'Send now') }}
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
import { adminApi } from '@/api/admin'
import EmptyState from '@/components/common/EmptyState.vue'

const items = ref([])
const templates = ref([])
const segments = ref([{ key: 'all_users', label: 'All active users' }])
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

function toLocalInput(iso) { return iso ? String(iso).slice(0, 16) : '' }

async function load() {
  loading.value = true
  try {
    items.value = await adminApi.listEmailCampaigns()
  } catch {
    error.value = 'Could not load campaigns. This account needs Email Marketing access.'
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
  } catch { error.value = 'Could not open that campaign.' }
}

function applyTemplate(id) {
  const t = templates.value.find(x => x.id === id)
  if (!t) return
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
  if (!form.name.trim()) { formError.value = 'A name is required.'; return }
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
    formError.value = e?.response?.data?.detail || e?.response?.data?.name || 'Could not save.'
  } finally {
    saving.value = false
  }
}

async function doTest() {
  testing.value = true; testMsg.value = ''
  try {
    await adminApi.testEmailCampaign(form.id, testEmail.value.trim())
    testMsg.value = 'Test email sent — check that inbox.'
  } catch (e) { testMsg.value = ''; formError.value = e?.response?.data?.detail || 'Test send failed.' }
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
    formError.value = e?.response?.data?.detail || 'Could not send.'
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
    formError.value = e?.response?.data?.detail || 'Could not pause/resume.'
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
    formError.value = 'Could not delete the campaign.'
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
