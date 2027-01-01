<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.emailTemplates.title')" :description="t('admin.emailTemplates.description')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.emailTemplates.new') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.emailTemplates.emptyTitle')"
      :empty-text="t('admin.emailTemplates.emptyText')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.emailTemplates.create') }}</button>
      </template>
      <AdminRow v-for="tpl in items" :key="tpl.id" :title="tpl.name" :subtitle="tpl.subject || t('admin.emailTemplates.noSubject')" @open="startEdit(tpl)">
        <template #badges>
          <AdminPill v-if="tpl.slug">{{ t('admin.emailTemplates.system') }}</AdminPill>
          <AdminPill v-if="tpl.slug && !tpl.is_active" tone="note">{{ t('admin.emailTemplates.inactiveFallback') }}</AdminPill>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(tpl)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = tpl">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <AppDialog
      v-if="editing"
      ref="dialog"
      size="xl"
      :title="form.id ? t('admin.emailTemplates.edit') : t('admin.emailTemplates.new')"
      :close-label="t('admin.common.close')"
      :guard="guard"
      @close="editing = false"
    >
      <template #status>
        <span v-if="saved" role="status" class="text-sm font-medium text-heading">{{ t('admin.common.saved') }}</span>
      </template>

      <div class="grid grid-cols-1 gap-7 lg:grid-cols-2">
        <div class="min-w-0 space-y-5">
          <div v-if="form.slug" class="flex flex-wrap items-center gap-2 bg-panel text-heading text-xs px-3 py-2 rounded-control">
            <span class="font-semibold uppercase tracking-wide">{{ t('admin.emailTemplates.systemTemplate') }}</span>
            <code class="font-mono" dir="ltr">{{ form.slug }}</code>
            <span class="text-heading">{{ t('admin.emailTemplates.systemHint') }}</span>
          </div>
          <div>
            <label for="emailtemplates-name" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.name') }} <span class="text-danger">*</span></label>
            <input id="emailtemplates-name" v-model="form.name" type="text" :placeholder="t('admin.emailTemplates.namePlaceholder')" class="athar-control" />
          </div>
          <div>
            <label for="emailtemplates-subject" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.subject') }}</label>
            <input id="emailtemplates-subject" v-model="form.subject" type="text" :placeholder="t('admin.emailTemplates.subjectPlaceholder')" class="athar-control" />
          </div>
          <div v-if="form.slug" class="flex min-h-11 items-center gap-2">
            <input id="is_active" v-model="form.is_active" type="checkbox" class="accent-navy" />
            <label for="is_active" class="text-sm text-body">{{ t('admin.emailTemplates.activeHint') }}</label>
          </div>

          <!-- Merge-tag palette — copy to clipboard, scoped to this template's slug -->
          <div>
            <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailTemplates.tags') }}</label>
            <div class="flex flex-wrap gap-1.5">
              <button v-for="tag in availableTags" :key="tag" type="button" @click="copyTag(tag)" dir="ltr"
                class="min-h-11 px-3 rounded-full bg-panel hover:bg-navy/10 hover:text-navy font-mono text-xs transition-colors">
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
                class="athar-control py-3 font-mono text-xs resize-y" />
              <p class="text-xs text-quiet mt-1">{{ t('admin.emailTemplates.rawHint') }}</p>
            </template>
          </div>
        </div>

        <div class="min-w-0 space-y-5 lg:border-s lg:border-divider lg:ps-7">
          <!-- Preview — rendered in a sandboxed iframe (scripts disabled, isolated
               origin) so authored HTML can never run JS in the admin's session. -->
          <div class="space-y-1.5">
            <p class="text-sm font-medium text-body">{{ t('admin.common.preview') }} <span class="text-quiet font-normal">{{ t('admin.emailTemplates.sampleData') }}</span></p>
            <div class="border border-divider rounded-control overflow-hidden">
              <iframe :srcdoc="previewDoc" sandbox="" :title="t('admin.emailTemplates.previewTitle')"
                class="w-full h-[28rem] border-0 bg-white" />
            </div>
          </div>

          <!-- Send a single test email of the current content -->
          <div class="border-t border-divider pt-5">
            <p class="block text-sm font-medium text-body mb-1.5">{{ t('admin.emailTemplates.sendATest') }}</p>
            <div class="flex gap-2">
              <input :aria-label="t('admin.emailTemplates.sendTestTo')" v-model="testEmail" type="email" dir="ltr" :placeholder="t('admin.emailTemplates.emailPlaceholder')" class="athar-control min-w-0 flex-1" />
              <button type="button" :disabled="testing || !testEmail" @click="doTest" class="athar-btn-secondary">
                {{ testing ? t('admin.emailTemplates.sending') : t('admin.emailTemplates.sendTest') }}
              </button>
            </div>
            <p v-if="testMsg" class="text-xs mt-1.5" :class="testOk ? 'text-heading' : 'text-danger'">{{ testMsg }}</p>
            <p class="text-xs text-quiet mt-1">{{ t('admin.emailTemplates.testHint') }}</p>
          </div>
        </div>
      </div>

      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" :disabled="saving" @click="save" class="athar-btn-primary">
          {{ saving ? t('admin.common.saving') : (form.id ? t('admin.common.save') : t('admin.common.create')) }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.emailTemplates.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.emailTemplates.deleteBody" tag="p" scope="global">
        <template #name><strong>{{ deleteTarget.name }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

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
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { adminApi } from '@/api/admin'
import { useFeaturesStore } from '@/stores/features'
import EmailBlockEditor from '@/components/blocks/EmailBlockEditor.vue'
import { MERGE_TAG_CATALOGUE } from '@/components/blocks/emailBlockKit'

const features = useFeaturesStore()
const { t } = useI18n()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const dialog = ref(null)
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

// Mapped like the payload: the block editor adds its own list keys, which are not edits.
const guard = computed(() => ({
  name: form.name, subject: form.subject, is_active: form.is_active, html_body: form.html_body,
  content_blocks: form.content_blocks.map(b => ({ type: b.type, body: b.body })),
}))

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
  error.value = ''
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
  formError.value = ''; saved.value = false; error.value = ''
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
    await nextTick()
    dialog.value?.markClean()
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
