<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.announcements.title')" :description="t('admin.announcements.subtitle')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="startNew">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.announcements.new') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList
      :count="items.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.announcements.emptyTitle')"
      :empty-text="t('admin.announcements.emptyText')"
    >
      <template #empty>
        <button type="button" class="athar-btn-primary" @click="startNew">{{ t('admin.announcements.create') }}</button>
      </template>
      <AdminRow v-for="a in items" :key="a.id" :title="a.title" :subtitle="scheduleLabel(a)" @open="startEdit(a)">
        <template #badges>
          <AdminPill :tone="a.is_active ? 'on' : 'off'">{{ a.is_active ? t('admin.common.active') : t('admin.announcements.off') }}</AdminPill>
        </template>
        <template #side>
          <span>{{ t('admin.announcements.views') }}: {{ a.views }}</span>
          <span>{{ t('admin.announcements.dismissed') }}: {{ a.dismissed }}</span>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-pencil" @click="startEdit(a)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = a">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <AppDialog
      v-if="editing"
      size="xl"
      :title="form.id ? t('admin.announcements.edit') : t('admin.announcements.new')"
      :close-label="t('admin.common.close')"
      :guard="form"
      @close="editing = false"
    >
      <div class="grid grid-cols-1 gap-7 lg:grid-cols-3">
        <!-- Content -->
        <div class="space-y-5 lg:col-span-2">
          <div>
            <label for="announcements-title" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.title') }} <span class="text-danger">*</span></label>
            <input id="announcements-title" v-model="form.title" type="text" :placeholder="t('admin.announcements.titlePlaceholder')" class="athar-control" />
          </div>
          <BlockEditor v-model="form.content_blocks" @error="formError = $event" />
        </div>

        <!-- Settings -->
        <div class="space-y-5 lg:border-s lg:border-divider lg:ps-7">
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
            <input id="announcements-priority" v-model.number="form.priority" type="number" class="athar-control" />
            <p class="text-xs text-quiet mt-1">{{ t('admin.announcements.priorityHint') }}</p>
          </div>

          <div>
            <label for="announcements-starts-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.announcements.from') }}</label>
            <input id="announcements-starts-at" v-model="form.starts_at" type="datetime-local" class="athar-control" />
          </div>
          <div>
            <label for="announcements-ends-at" class="block text-sm font-medium text-body mb-1.5">{{ t('admin.announcements.until') }}</label>
            <input id="announcements-ends-at" v-model="form.ends_at" type="datetime-local" class="athar-control" />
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

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.announcements.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.announcements.deleteText" tag="p">
        <template #title><strong>{{ deleteTarget.title }}</strong></template>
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
import { ref, reactive, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import BlockEditor from '@/components/blocks/BlockEditor.vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n()

const items = ref([])
const loading = ref(true)
const error = ref('')

const editing = ref(false)
const form = reactive({ id: null, title: '', is_active: false, priority: 0, starts_at: '', ends_at: '', content_blocks: [], views: 0, dismissed: 0 })
const saving = ref(false)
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
  error.value = ''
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
  editing.value = true
}

async function startEdit(row) {
  error.value = ''
  formError.value = ''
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
    if (form.id) await adminApi.updateAnnouncement(form.id, payload)
    else await adminApi.createAnnouncement(payload)
    editing.value = false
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
