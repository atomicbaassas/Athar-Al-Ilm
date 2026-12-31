<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.emailTemplates.title')" :description="t('admin.emailTemplates.description')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.emailTemplates.new') }}
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 3" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.emailTemplates.emptyTitle')"
        :description="t('admin.emailTemplates.emptyText')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.emailTemplates.create') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-hidden shadow-sm divide-y divide-divider">
        <button v-for="tpl in items" :key="tpl.id" @click="startEdit(tpl)"
          class="w-full text-start px-5 py-4 hover:bg-page transition-colors flex items-center justify-between gap-4">
          <div class="min-w-0 flex items-center gap-2.5">
            <div class="min-w-0">
              <p class="font-medium text-heading truncate">{{ tpl.name }}</p>
              <p class="text-xs text-quiet truncate">{{ tpl.subject || t('admin.emailTemplates.noSubject') }}</p>
            </div>
            <span v-if="tpl.slug" class="shrink-0 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-panel text-heading">{{ t('admin.emailTemplates.system') }}</span>
            <span v-if="tpl.slug && !tpl.is_active" class="shrink-0 text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-panel text-quiet">{{ t('admin.emailTemplates.inactiveFallback') }}</span>
          </div>
          <svg class="icon-dir w-4 h-4 text-quiet shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>
        </button>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? t('admin.emailTemplates.edit') : t('admin.emailTemplates.new')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.common.saved') }} ✓</span>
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
            <div v-if="form.slug" class="flex items-center gap-2 bg-panel border border-divider text-heading text-xs px-3 py-2 rounded-xl">
              <span class="font-semibold uppercase tracking-wide">{{ t('admin.emailTemplates.systemTemplate') }}</span>
              <code class="font-mono" dir="ltr">{{ form.slug }}</code>
              <span class="text-heading">{{ t('admin.emailTemplates.systemHint') }}</span>
            </div>
            <div>
              <label for="emailtemplates-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
              <input id="emailtemplates-name" v-model="form.name" type="text" :placeholder="t('admin.emailTemplates.namePlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="emailtemplates-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.subject') }}</label>
              <input id="emailtemplates-subject" v-model="form.subject" type="text" :placeholder="t('admin.emailTemplates.subjectPlaceholder')"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div v-if="form.slug" class="flex items-center gap-2">
              <input id="is_active" v-model="form.is_active" type="checkbox" class="accent-navy" />
              <label for="is_active" class="text-sm text-body">{{ t('admin.emailTemplates.activeHint') }}</label>
            </div>

            <!-- Merge-tag palette — copy to clipboard, scoped to this template's slug -->
            <div>
              <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailTemplates.tags') }}</label>
              <div class="flex flex-wrap gap-1.5">
                <button v-for="tag in availableTags" :key="tag" type="button" @click="copyTag(tag)" dir="ltr"
                  class="px-2 py-1 rounded-full bg-panel hover:bg-navy/10 hover:text-navy font-mono text-xs transition-colors">
                  {{ tagLabel(tag) }}
                </button>
              </div>
              <p v-if="copiedTag" class="text-xs text-heading mt-1">{{ t('admin.emailTemplates.copied', { tag: tagLabel(copiedTag) }) }}</p>
              <p v-else class="text-xs text-quiet mt-1">{{ t('admin.emailTemplates.tagHint') }}</p>
            </div>

            <div>
              <label for="emailtemplates-html-body" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailTemplates.content') }}</label>
              <EmailBlockEditor v-if="features.isEnabled('email_template_editor')" v-model="form.content_blocks" @error="formError = $event" />
              <template v-else>
                <textarea id="emailtemplates-html-body" v-model="form.html_body" rows="16" spellcheck="false" dir="ltr"
                  :placeholder="`<h1>${t('admin.emailTemplates.htmlHeading')}</h1><p>${t('admin.emailTemplates.htmlText')}</p>`"
                  class="w-full border border-divider rounded-xl px-4 py-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 resize-y" />
                <p class="text-xs text-quiet mt-1">{{ t('admin.emailTemplates.rawHint') }}</p>
              </template>
            </div>
          </div>

          <!-- Send a single test email of the current content -->
          <div class="bg-white border border-divider rounded-2xl p-4 shadow-sm">
            <p class="text-sm font-medium text-body mb-2">{{ t('admin.emailTemplates.sendATest') }}</p>
            <div class="flex gap-2">
              <input :aria-label="t('admin.emailTemplates.sendTestTo')" v-model="testEmail" type="email" dir="ltr" :placeholder="t('admin.emailTemplates.emailPlaceholder')"
                class="flex-1 border border-divider rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <button :disabled="testing || !testEmail" @click="doTest"
                class="bg-panel hover:bg-divider disabled:opacity-50 text-body text-sm font-medium px-3 py-2 rounded-xl transition-colors whitespace-nowrap min-h-11">
                {{ testing ? t('admin.emailTemplates.sending') : t('admin.emailTemplates.sendTest') }}
              </button>
            </div>
            <p v-if="testMsg" class="text-xs mt-1.5" :class="testOk ? 'text-heading' : 'text-danger'">{{ testMsg }}</p>
            <p class="text-xs text-quiet mt-1">{{ t('admin.emailTemplates.testHint') }}</p>
          </div>
        </div>

        <!-- Preview — rendered in a sandboxed iframe (scripts disabled, isolated
             origin) so authored HTML can never run JS in the admin's session. -->
        <div class="space-y-2">
          <p class="text-sm font-medium text-body">{{ t('admin.common.preview') }} <span class="text-quiet font-normal">{{ t('admin.emailTemplates.sampleData') }}</span></p>
          <div class="bg-white border border-divider rounded-2xl shadow-sm overflow-hidden">
            <iframe :srcdoc="previewDoc" sandbox="" :title="t('admin.emailTemplates.previewTitle')"
              class="w-full h-[28rem] border-0 bg-white" />
          </div>
        </div>
      </div>
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.emailTemplates.deleteTitle') }}</h3>
        <i18n-t keypath="admin.emailTemplates.deleteBody" tag="p" class="text-sm text-quiet mb-5">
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
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import EmailBlockEditor from '@/components/blocks/EmailBlockEditor.vue'
import { MERGE_TAG_CATALOGUE } from '@/components/blocks/emailBlockKit'
import EmptyState from '@/components/common/EmptyState.vue'

const features = useFeaturesStore()
const { t } = useI18n()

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

const previewHtml = ref('')
const previewFailed = ref(false)
const previewDoc = computed(() => previewHtml.value || (previewFailed.value
  ? `<p dir="auto" style="color:#c00;font-family:system-ui">${t('admin.emailTemplates.previewFailed')}</p>`
  : `<p dir="auto" style="color:#bbb;font-family:system-ui">${t('admin.emailTemplates.nothingToPreview')}</p>`))

// Only the latest request may write the preview; an older response that
// arrives late would otherwise show stale content.
let previewSeq = 0

async function refreshPreview() {
  const seq = ++previewSeq
  if (features.isEnabled('email_template_editor')) {
    if (!form.content_blocks.length) {
      previewHtml.value = ''
      previewFailed.value = false
      return
    }
    try {
      const { html } = await adminApi.previewEmailTemplate({ content_blocks: form.content_blocks })
      if (seq !== previewSeq) return
      previewHtml.value = html || ''
      previewFailed.value = false
    } catch {
      if (seq !== previewSeq) return
      previewHtml.value = ''
      previewFailed.value = true
    }
  } else {
    previewHtml.value = form.html_body || ''
    previewFailed.value = false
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
    error.value = t('admin.emailTemplates.loadError')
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
    const tpl = await adminApi.getEmailTemplate(row.id)
    Object.assign(form, {
      id: tpl.id, name: tpl.name, slug: tpl.slug || '', subject: tpl.subject,
      html_body: tpl.html_body, content_blocks: tpl.content_blocks || [], is_active: tpl.is_active !== false,
    })
    editing.value = true
    refreshPreview()
  } catch { error.value = t('admin.emailTemplates.openError') }
}

async function save() {
  formError.value = ''
  if (!form.name.trim()) { formError.value = t('admin.emailTemplates.nameRequired'); return }
  saving.value = true
  try {
    const payload = {
      name: form.name.trim(), subject: form.subject.trim(), is_active: form.is_active,
      ...(features.isEnabled('email_template_editor')
        ? { content_blocks: form.content_blocks.map(b => ({ type: b.type, body: { ...b.body } })) }
        : { html_body: form.html_body }),
    }
    if (!form.id) payload.slug = form.slug.trim()
    const tpl = form.id
      ? await adminApi.updateEmailTemplate(form.id, payload)
      : await adminApi.createEmailTemplate(payload)
    form.id = tpl.id
    form.html_body = tpl.html_body
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.name || e?.response?.data?.content_blocks || t('admin.emailTemplates.saveError')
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
    testMsg.value = t('admin.emailTemplates.testSent')
  } catch (e) {
    testOk.value = false
    testMsg.value = e?.response?.data?.detail || e?.response?.data?.email || t('admin.emailTemplates.testError')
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
    error.value = t('admin.emailTemplates.deleteError')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>
