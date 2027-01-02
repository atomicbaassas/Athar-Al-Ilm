<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.roles.title')" :description="t('admin.roles.description')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="openCreate">
          <i class="pi pi-plus" aria-hidden="true" />{{ t('admin.roles.newRole') }}
        </button>
      </template>
    </AdminPageHeader>

    <AdminList :count="roles.length" :loading="loading" :error="error">
      <AdminRow v-for="r in roles" :key="r.id" :title="r.label || r.name" :subtitle="accessLabel(r)" @open="openEdit(r)">
        <template #badges>
          <AdminPill v-if="r.is_system">{{ t('admin.roles.builtIn') }}</AdminPill>
        </template>
        <p v-if="r.description" class="mt-0.5 truncate text-sm text-quiet [unicode-bidi:plaintext] rtl:text-right">{{ r.description }}</p>
        <template v-if="!r.is_system" #menu>
          <AdminMenuItem icon="pi-pencil" @click="openEdit(r)">{{ t('admin.common.edit') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = r">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <!-- Built-in roles open read-only. -->
    <AppDialog
      v-if="editing"
      size="lg"
      :title="editing.is_system ? (editing.label || editing.name) : t(editing.id ? 'admin.roles.editRole' : 'admin.roles.newRole')"
      :close-label="t('admin.common.close')"
      :guard="editing"
      @close="editing = null"
    >
      <p v-if="editing.is_system" tabindex="0" class="mb-5 text-sm text-body">{{ t('admin.roles.builtInHint') }}</p>
      <fieldset class="space-y-5" :disabled="editing.is_system">
        <div v-if="!editing.id">
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.roles.nameHint') }}</label>
          <input :aria-label="t('admin.roles.roleName')" v-model="editing.name" type="text" dir="ltr" :placeholder="t('admin.roles.namePlaceholder')" class="athar-control" />
        </div>
        <div>
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.roles.label') }}</label>
          <input :aria-label="t('admin.roles.roleLabel')" v-model="editing.label" type="text" :placeholder="t('admin.roles.labelPlaceholder')" class="athar-control" />
        </div>
        <div>
          <label class="block text-sm font-medium text-body mb-1.5">{{ t('admin.common.description') }}</label>
          <input :aria-label="t('admin.common.description')" v-model="editing.description" type="text" :placeholder="t('admin.roles.descriptionPlaceholder')" class="athar-control" />
        </div>
        <div>
          <p class="block text-sm font-medium text-body mb-2">{{ t('admin.roles.sectionAccess') }}</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label v-for="s in sections" :key="s.key" class="flex items-center gap-2 text-sm text-body border border-divider rounded-control px-3 py-2 cursor-pointer hover:bg-page min-h-11">
              <input type="checkbox" :value="s.key" v-model="editing.sections" class="accent-navy" />
              {{ s.label }}
            </label>
          </div>
        </div>
      </fieldset>
      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t(editing.is_system ? 'admin.common.close' : 'admin.common.cancel') }}</button>
        <button v-if="!editing.is_system" type="button" class="athar-btn-primary" :disabled="saving || (!editing.id && !validName)" @click="save">
          {{ saving ? t('admin.common.saving') : (editing.id ? t('admin.roles.saveChanges') : t('admin.roles.createRole')) }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.roles.deleteTitle')" :busy="saving" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t scope="global" keypath="admin.roles.deleteBody" tag="p">
        <template #name>"<strong>{{ deleteTarget.label || deleteTarget.name }}</strong>"</template>
      </i18n-t>
    </ConfirmDelete>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import AdminList from '@/components/admin/AdminList.vue'
import AdminRow from '@/components/admin/AdminRow.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import AdminMenuItem from '@/components/admin/AdminMenuItem.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import AppDialog from '@/components/common/AppDialog.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, onMounted } from 'vue'
import { adminApi } from '@/api/admin'

const { t } = useI18n()

const roles = ref([])
const sections = ref([])
const loading = ref(true)
const error = ref('')
const formError = ref('')
const saving = ref(false)

const editing = ref(null)        // { id?, name, label, description, sections: [] }
const deleteTarget = ref(null)

const validName = computed(() => /^[a-z0-9][a-z0-9_-]{1,49}$/.test((editing.value?.name || '').trim()))

function sectionLabel(key) {
  return sections.value.find(s => s.key === key)?.label || key
}

// Phones hide the side column, so the count and access go in the subtitle.
function accessLabel(r) {
  const access = r.sections.length ? r.sections.map(sectionLabel).join(', ') : t('admin.roles.noAccess')
  return `${t('admin.roles.userCount', r.user_count)} · ${access}`
}

function openCreate() {
  formError.value = ''
  editing.value = { name: '', label: '', description: '', sections: [] }
}
function openEdit(r) {
  formError.value = ''
  editing.value = { id: r.id, is_system: r.is_system, name: r.name, label: r.label, description: r.description, sections: [...r.sections] }
}

function apiError(e, fallback) {
  return e?.response?.data?.name || e?.response?.data?.detail || fallback
}

async function save() {
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      label: editing.value.label,
      description: editing.value.description,
      sections: editing.value.sections,
    }
    if (editing.value.id) {
      const updated = await adminApi.updateRole(editing.value.id, payload)
      const i = roles.value.findIndex(r => r.id === updated.id)
      if (i !== -1) roles.value[i] = updated
    } else {
      const created = await adminApi.createRole({ name: editing.value.name.trim().toLowerCase(), ...payload })
      roles.value.push(created)
    }
    editing.value = null
  } catch (e) {
    formError.value = apiError(e, t('admin.roles.saveError'))
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  saving.value = true
  error.value = ''
  try {
    await adminApi.deleteRole(deleteTarget.value.id)
    roles.value = roles.value.filter(r => r.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch (e) {
    error.value = apiError(e, t('admin.roles.deleteError'))
    deleteTarget.value = null
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    sections.value = await adminApi.listSections()
    roles.value = await adminApi.listRoles()
  } catch {
    error.value = t('admin.roles.loadError')
  } finally {
    loading.value = false
  }
})
</script>
