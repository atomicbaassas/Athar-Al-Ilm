<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader title="Email Templates" description="Reusable subject + layout for your campaigns and system emails.">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            New template
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        title="No templates yet"
        description="Create a template to reuse in campaigns."
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            Create template
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-hidden shadow-sm divide-y divide-divider">
        <button v-for="t in items" :key="t.id" @click="startEdit(t)"
          class="w-full text-start px-5 py-4 hover:bg-page transition-colors flex items-center justify-between gap-4">
          <div class="min-w-0 flex items-center gap-2.5">
            <div class="min-w-0">
              <p class="font-medium text-heading truncate">{{ t.name }}</p>
              <p class="text-xs text-quiet truncate">{{ t.subject || 'No subject' }}</p>
            </div>
            <span v-if="t.slug" class="shrink-0 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-panel text-heading">System</span>
            <span v-if="t.slug && !t.is_active" class="shrink-0 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-panel text-quiet">Inactive (fallback in use)</span>
          </div>
          <svg class="w-4 h-4 text-quiet shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? 'Edit template' : 'New template'">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">Saved ✓</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <button v-if="form.id" type="button" @click="deleteTarget = { id: form.id, name: form.name }"
            class="min-h-11 px-3 text-sm font-semibold text-danger transition-colors">Delete</button>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">Cancel</button>
          <button :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? 'Saving…' : (form.id ? 'Save' : 'Create') }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div class="space-y-4">
          <div class="athar-card space-y-3">
            <div v-if="form.slug" class="flex items-center gap-2 bg-panel border border-divider text-heading text-xs px-3 py-2 rounded-xl">
              <span class="font-semibold uppercase tracking-wide">System template</span>
              <code class="font-mono">{{ form.slug }}</code>
              <span class="text-heading">— used automatically for this system email. Deactivate below to fall back to the built-in copy.</span>
            </div>
            <div>
              <label for="emailtemplates-name" class="block text-sm font-medium text-body mb-1.5">Name <span class="text-danger">*</span></label>
              <input id="emailtemplates-name" v-model="form.name" type="text" placeholder="e.g. Monthly newsletter"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="emailtemplates-subject" class="block text-sm font-medium text-body mb-1.5">Subject</label>
              <input id="emailtemplates-subject" v-model="form.subject" type="text" placeholder="Email subject line"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div v-if="form.slug" class="flex items-center gap-2">
              <input id="is_active" v-model="form.is_active" type="checkbox" class="accent-navy" />
              <label for="is_active" class="text-sm text-body">Active (unchecking forces the hardcoded fallback copy for this email)</label>
            </div>

            <!-- Merge-tag palette — copy to clipboard, scoped to this template's slug -->
            <div>
              <label class="block text-sm font-medium text-body mb-1.5">Personalization tags</label>
              <div class="flex flex-wrap gap-1.5">
                <button v-for="tag in availableTags" :key="tag" type="button" @click="copyTag(tag)"
                  class="px-2 py-1 rounded-full bg-panel hover:bg-navy/10 hover:text-navy font-mono text-xs transition-colors">
                  {{ tagLabel(tag) }}
                </button>
              </div>
              <p v-if="copiedTag" class="text-xs text-heading mt-1">Copied {{ tagLabel(copiedTag) }} — paste it into a block field.</p>
              <p v-else class="text-xs text-quiet mt-1">Click a tag to copy it, then paste into a text/header/button field above.</p>
            </div>

            <div>
              <label for="emailtemplates-html-body" class="block text-sm font-medium text-body mb-1.5">Content</label>
              <EmailBlockEditor v-if="features.isEnabled('email_template_editor')" v-model="form.content_blocks" @error="formError = $event" />
              <template v-else>
                <textarea id="emailtemplates-html-body" v-model="form.html_body" rows="16" spellcheck="false"
                  placeholder="<h1>Hello!</h1><p>Your message…</p>"
                  class="w-full border border-divider rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 resize-y" />
                <p class="text-xs text-quiet mt-1">Raw HTML. An unsubscribe footer is appended automatically when sent.</p>
              </template>
            </div>
          </div>

          <!-- Send a single test email of the current content -->
          <div class="bg-white border border-divider rounded-2xl p-4 shadow-sm">
            <p class="text-sm font-medium text-body mb-2">Send a test</p>
            <div class="flex gap-2">
              <input aria-label="Send a test to" v-model="testEmail" type="email" placeholder="Enter your email"
                class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <button :disabled="testing || !testEmail" @click="doTest"
                class="bg-panel hover:bg-divider disabled:opacity-50 text-body text-sm font-medium px-3 py-2 rounded-xl transition-colors whitespace-nowrap min-h-11">
                {{ testing ? 'Sending…' : 'Send test' }}
              </button>
            </div>
            <p v-if="testMsg" class="text-xs mt-1.5" :class="testOk ? 'text-heading' : 'text-danger'">{{ testMsg }}</p>
            <p class="text-xs text-quiet mt-1">Sends the current subject + body (with sample personalization data) to one address. Configure SMTP in Email Settings first (in dev it prints to the server log).</p>
          </div>
        </div>

        <!-- Preview — rendered in a sandboxed iframe (scripts disabled, isolated
             origin) so authored HTML can never run JS in the admin's session. -->
        <div class="space-y-2">
          <p class="text-sm font-medium text-body">Preview <span class="text-quiet font-normal">(sample data)</span></p>
          <div class="bg-white border border-divider rounded-2xl shadow-sm overflow-hidden">
            <iframe :srcdoc="previewDoc" sandbox="" title="Email preview"
              class="w-full h-[28rem] border-0 bg-white" />
          </div>
        </div>
      </div>
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">Delete template?</h3>
        <p class="text-sm text-quiet mb-5"><strong>{{ deleteTarget.name }}</strong> will be removed.</p>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">Cancel</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deleting ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import EmailBlockEditor from '@/components/blocks/EmailBlockEditor.vue'
import { MERGE_TAG_CATALOGUE } from '@/components/blocks/emailBlockKit'
import EmptyState from '@/components/common/EmptyState.vue'

const features = useFeaturesStore()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(null)
const form = reactive({ id: null, name: '', slug: '', subject: '', html_body: '', content_blocks: [], is_active: true })
const saving = ref(false)
const saved = ref(false)
const formError = ref('')

const deleteTarget = ref(null)
const deleting = ref(false)

const testEmail = ref('')
const testing = ref(false)
const testMsg = ref('')
const testOk = ref(false)

const copiedTag = ref('')

const availableTags = computed(() => {
  const scope = form.slug && MERGE_TAG_CATALOGUE[form.slug] ? form.slug : 'automation'
  return [...MERGE_TAG_CATALOGUE.universal, ...(MERGE_TAG_CATALOGUE[scope] || [])]
})

// Kept as a function (not inlined in the template) — writing literal {{ }}
// characters directly inside a Vue mustache interpolation confuses the SFC
// compiler's delimiter scanner.
function tagLabel(tag) {
  return `{{${tag}}}`
}

async function copyTag(tag) {
  try {
    await navigator.clipboard.writeText(tagLabel(tag))
  } catch { /* clipboard unavailable — chip still shows the tag to copy manually */ }
  copiedTag.value = tag
  setTimeout(() => { if (copiedTag.value === tag) copiedTag.value = '' }, 2000)
}

const previewDoc = ref('<p style="color:#bbb;font-family:system-ui">Nothing to preview yet.</p>')

// Only the latest request may write the preview; an older response that
// arrives late would otherwise show stale content.
let previewSeq = 0

async function refreshPreview() {
  const seq = ++previewSeq
  if (features.isEnabled('email_template_editor')) {
    if (!form.content_blocks.length) {
      previewDoc.value = '<p style="color:#bbb;font-family:system-ui">Nothing to preview yet.</p>'
      return
    }
    try {
      const { html } = await adminApi.previewEmailTemplate({ content_blocks: form.content_blocks })
      if (seq !== previewSeq) return
      previewDoc.value = html || '<p style="color:#bbb;font-family:system-ui">Nothing to preview yet.</p>'
    } catch {
      if (seq !== previewSeq) return
      previewDoc.value = '<p style="color:#c00;font-family:system-ui">Preview failed.</p>'
    }
  } else {
    previewDoc.value = form.html_body || '<p style="color:#bbb;font-family:system-ui">Nothing to preview yet.</p>'
  }
}

let previewTimer = null
watch(() => [form.content_blocks, form.html_body], () => {
  clearTimeout(previewTimer)
  previewTimer = setTimeout(refreshPreview, 400)
}, { deep: true })

async function load() {
  loading.value = true
  try {
    items.value = await adminApi.listEmailTemplates()
  } catch {
    error.value = 'Could not load templates. This account needs Email Marketing access.'
  } finally {
    loading.value = false
  }
}

function startNew() {
  Object.assign(form, { id: null, name: '', slug: '', subject: '', html_body: '', content_blocks: [], is_active: true })
  formError.value = ''; saved.value = false; editing.value = true
  refreshPreview()
}

async function startEdit(row) {
  formError.value = ''; saved.value = false
  try {
    const t = await adminApi.getEmailTemplate(row.id)
    Object.assign(form, {
      id: t.id, name: t.name, slug: t.slug || '', subject: t.subject,
      html_body: t.html_body, content_blocks: t.content_blocks || [], is_active: t.is_active !== false,
    })
    editing.value = true
    refreshPreview()
  } catch { error.value = 'Could not open that template.' }
}

async function save() {
  formError.value = ''
  if (!form.name.trim()) { formError.value = 'A name is required.'; return }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(), subject: form.subject.trim(), is_active: form.is_active,
      ...(features.isEnabled('email_template_editor')
        ? { content_blocks: form.content_blocks.map(b => ({ type: b.type, body: { ...b.body } })) }
        : { html_body: form.html_body }),
    }
    if (!form.id) payload.slug = form.slug.trim()
    const t = form.id
      ? await adminApi.updateEmailTemplate(form.id, payload)
      : await adminApi.createEmailTemplate(payload)
    form.id = t.id
    form.html_body = t.html_body
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.name || e?.response?.data?.content_blocks || 'Could not save.'
  } finally {
    saving.value = false
  }
}

async function doTest() {
  testing.value = true; testMsg.value = ''
  try {
    let html_body = form.html_body
    if (features.isEnabled('email_template_editor') && form.content_blocks.length) {
      const preview = await adminApi.previewEmailTemplate({ content_blocks: form.content_blocks })
      html_body = preview.html
    }
    await adminApi.testSendEmail({
      email: testEmail.value.trim(),
      subject: form.subject,
      html_body,
    })
    testOk.value = true
    testMsg.value = 'Sent — check that inbox (or the server log in dev).'
  } catch (e) {
    testOk.value = false
    testMsg.value = e?.response?.data?.detail || e?.response?.data?.email || 'Could not send the test.'
  } finally {
    testing.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteEmailTemplate(deleteTarget.value.id)
    if (form.id === deleteTarget.value.id) editing.value = null
    deleteTarget.value = null
    await load()
  } catch {
    error.value = 'Could not delete this template.'
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>
