<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <!-- ── LIST MODE ─────────────────────────────────────────────── -->
    <template v-if="!editing">
      <AdminPageHeader :title="t('admin.announcements.title')" :description="t('admin.announcements.subtitle')">
        <template #actions>
          <button type="button" class="athar-btn-primary" @click="startNew">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
            {{ t('admin.announcements.new') }}
          </button>
        </template>
      </AdminPageHeader>

      <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

      <div v-if="loading" class="space-y-2 animate-pulse">
        <div v-for="n in 4" :key="n" class="bg-panel rounded-xl h-16" />
      </div>

      <EmptyState
        v-else-if="items.length === 0"
        :title="t('admin.announcements.emptyTitle')"
        :description="t('admin.announcements.emptyText')"
      >
        <template #action>
          <button type="button" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold" @click="startNew">
            {{ t('admin.announcements.create') }}
          </button>
        </template>
      </EmptyState>

      <div v-else class="bg-white border border-divider rounded-2xl overflow-x-auto shadow-sm">
        <table class="w-full text-sm">
          <thead>
            <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
              <th class="px-5 py-3 text-start font-medium">{{ t('admin.common.title') }}</th>
              <th class="px-4 py-3 text-start font-medium">{{ t('admin.common.status') }}</th>
              <th class="px-4 py-3 text-start font-medium hidden sm:table-cell">{{ t('admin.announcements.schedule') }}</th>
              <th class="px-4 py-3 text-end font-medium">{{ t('admin.announcements.views') }}</th>
              <th class="px-4 py-3 text-end font-medium hidden sm:table-cell">{{ t('admin.announcements.dismissed') }}</th>
              <th class="px-4 py-3 text-end font-medium w-px"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in items" :key="a.id" class="border-b border-divider last:border-0 hover:bg-page transition-colors cursor-pointer" @click="startEdit(a)">
              <td class="px-5 py-3 font-medium text-heading">
                {{ a.title }}
                <span class="text-quiet ms-1">· {{ t('admin.announcements.blocks', a.block_count) }}</span>
              </td>
              <td class="px-4 py-3">
                <span v-if="a.is_active" class="text-xs font-semibold px-2 py-0.5 rounded-md bg-navy text-on-navy">{{ t('admin.common.active') }}</span>
                <span v-else class="text-xs font-semibold px-2 py-0.5 rounded-md bg-panel text-quiet">{{ t('admin.announcements.off') }}</span>
              </td>
              <td class="px-4 py-3 text-quiet text-xs hidden sm:table-cell">{{ scheduleLabel(a) }}</td>
              <td class="px-4 py-3 text-end font-semibold text-body">{{ a.views }}</td>
              <td class="px-4 py-3 text-end text-quiet hidden sm:table-cell">{{ a.dismissed }}</td>
              <td class="px-4 py-3 text-end">
                <button v-tooltip.top="t('admin.common.delete')" @click.stop="deleteTarget = a" :aria-label="t('admin.common.delete')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ── EDIT MODE ─────────────────────────────────────────────── -->
    <template v-else>
      <AdminPageHeader :title="form.id ? t('admin.announcements.edit') : t('admin.announcements.new')">
        <template #actions>
          <span v-if="saved" class="text-sm font-medium text-heading">{{ t('admin.announcements.savedMark') }}</span>
          <span v-if="formError" class="text-sm text-danger">{{ formError }}</span>
          <button type="button" class="min-h-11 px-2 text-sm font-semibold text-body hover:text-heading transition-colors" @click="editing = null">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving" @click="save" class="athar-btn-primary">
            {{ saving ? t('admin.common.saving') : (form.id ? t('admin.common.save') : t('admin.common.create')) }}
          </button>
        </template>
      </AdminPageHeader>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <!-- Content -->
        <div class="lg:col-span-2 space-y-4">
          <div class="athar-card">
            <label for="announcements-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
            <input id="announcements-title" v-model="form.title" type="text" :placeholder="t('admin.announcements.titlePlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <BlockEditor v-model="form.content_blocks" @error="formError = $event" />
        </div>

        <!-- Settings -->
        <div class="lg:col-span-1 space-y-4">
          <div class="athar-card space-y-3">
            <div class="flex items-center justify-between">
              <div>
                <p class="text-sm font-medium text-body">{{ t('admin.common.active') }}</p>
                <p class="text-xs text-quiet mt-0.5">{{ t('admin.announcements.activeHint') }}</p>
              </div>
              <button type="button" role="switch" :aria-checked="form.is_active" :aria-label="t('admin.common.active')" @click="form.is_active = !form.is_active"
                class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors"
                :class="form.is_active ? 'bg-navy' : 'bg-field'">
                <span class="inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform"
                  :class="form.is_active ? 'translate-x-5 rtl:-translate-x-5' : 'translate-x-1.5 rtl:-translate-x-1.5'" />
              </button>
            </div>

            <div>
              <label for="announcements-priority" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.announcements.priority') }}</label>
              <input id="announcements-priority" v-model.number="form.priority" type="number"
                class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <p class="text-xs text-quiet mt-1">{{ t('admin.announcements.priorityHint') }}</p>
            </div>

            <div>
              <label for="announcements-starts-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.announcements.from') }}</label>
              <input id="announcements-starts-at" v-model="form.starts_at" type="datetime-local"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
            </div>
            <div>
              <label for="announcements-ends-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.announcements.until') }}</label>
              <input id="announcements-ends-at" v-model="form.ends_at" type="datetime-local"
                class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
              <p class="text-xs text-quiet mt-1">{{ t('admin.announcements.utcHint') }}</p>
            </div>

            <div v-if="form.id" class="pt-3 border-t border-divider text-xs text-quiet space-y-1">
              <i18n-t keypath="admin.announcements.viewsCount" tag="p">
                <template #n><span class="text-body font-semibold">{{ form.views }}</span></template>
              </i18n-t>
              <i18n-t keypath="admin.announcements.dismissedCount" tag="p">
                <template #n><span class="text-body font-semibold">{{ form.dismissed }}</span></template>
              </i18n-t>
            </div>

            <button v-if="form.id" @click="deleteTarget = { id: form.id, title: form.title }"
              class="w-full text-sm text-danger border border-danger/40 hover:bg-danger-bg rounded-xl py-2 transition-colors min-h-11">
              {{ t('admin.announcements.delete') }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.announcements.deleteTitle') }}</h3>
        <i18n-t keypath="admin.announcements.deleteText" tag="p" class="text-sm text-quiet mb-5">
          <template #title><strong>{{ deleteTarget.title }}</strong></template>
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
import { ref, reactive, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import BlockEditor from '@/components/blocks/BlockEditor.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(null)   // null = list; truthy = editor open
const form = reactive({ id: null, title: '', is_active: false, priority: 0, starts_at: '', ends_at: '', content_blocks: [], views: 0, dismissed: 0 })
const saving = ref(false)
const saved = ref(false)
const formError = ref('')

const deleteTarget = ref(null)
const deleting = ref(false)

function toLocalInput(iso) {
  return iso ? String(iso).slice(0, 16) : ''
}

function scheduleLabel(a) {
  if (!a.starts_at && !a.ends_at) return t('admin.announcements.always')
  const fmt = (iso) => iso ? String(iso).slice(0, 16).replace('T', ' ') : '…'
  return t('admin.announcements.range', { from: fmt(a.starts_at), to: fmt(a.ends_at) })
}

async function load() {
  loading.value = true
  try {
    items.value = await adminApi.listAnnouncements()
  } catch {
    error.value = t('admin.announcements.errors.load')
  } finally {
    loading.value = false
  }
}

function startNew() {
  Object.assign(form, { id: null, title: '', is_active: false, priority: 0, starts_at: '', ends_at: '', content_blocks: [], views: 0, dismissed: 0 })
  formError.value = ''
  saved.value = false
  editing.value = true
}

async function startEdit(row) {
  formError.value = ''
  saved.value = false
  try {
    const a = await adminApi.getAnnouncement(row.id)
    Object.assign(form, {
      id: a.id,
      title: a.title,
      is_active: a.is_active,
      priority: a.priority || 0,
      starts_at: toLocalInput(a.starts_at),
      ends_at: toLocalInput(a.ends_at),
      content_blocks: (a.content_blocks || []).map(b => ({ type: b.type, body: { ...b.body } })),
      views: a.views || 0,
      dismissed: a.dismissed || 0,
    })
    editing.value = true
  } catch {
    error.value = t('admin.announcements.errors.open')
  }
}

async function save() {
  formError.value = ''
  if (!form.title.trim()) { formError.value = t('admin.announcements.errors.title'); return }
  saving.value = true
  try {
    const payload = {
      title: form.title.trim(),
      is_active: form.is_active,
      priority: form.priority || 0,
      starts_at: form.starts_at || '',
      ends_at: form.ends_at || '',
      content_blocks: form.content_blocks.map(b => ({ type: b.type, body: b.body })),
    }
    const saved_a = form.id
      ? await adminApi.updateAnnouncement(form.id, payload)
      : await adminApi.createAnnouncement(payload)
    form.id = saved_a.id
    form.views = saved_a.views || 0
    form.dismissed = saved_a.dismissed || 0
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
    await load()
  } catch (e) {
    formError.value = e?.response?.data?.content_blocks || e?.response?.data?.title || t('admin.announcements.errors.save')
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  deleting.value = true
  try {
    await adminApi.deleteAnnouncement(deleteTarget.value.id)
    if (form.id === deleteTarget.value.id) editing.value = null
    deleteTarget.value = null
    await load()
  } catch {
    error.value = t('admin.announcements.errors.delete')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(load)
</script>
