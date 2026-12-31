<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="detail">

    <!-- Header -->
    <AdminPageHeader :title="t('admin.roles.title')" :description="t('admin.roles.description')">
      <template #actions>
        <button type="button" class="athar-btn-primary" @click="openCreate">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16m8-8H4"/></svg>
          {{ t('admin.roles.newRole') }}
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="actionError" class="bg-danger-bg border border-danger/40 text-danger px-5 py-3 rounded-xl text-sm mb-6 flex items-start justify-between gap-3">
      <span>{{ actionError }}</span>
      <button @click="actionError = ''" class="text-danger shrink-0">✕</button>
    </div>
    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

    <div v-if="loading" class="space-y-3 animate-pulse">
      <div v-for="n in 4" :key="n" class="bg-panel rounded-2xl h-24" />
    </div>

    <!-- Role list -->
    <div v-else class="space-y-3">
      <div v-for="r in roles" :key="r.id" class="athar-card">
        <div class="flex items-start justify-between gap-4">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <h3 class="font-semibold text-heading capitalize">{{ r.label || r.name }}</h3>
              <span v-if="r.is_system" class="text-xs font-semibold uppercase tracking-wide px-2 py-0.5 rounded-md bg-panel text-quiet">{{ t('admin.roles.builtIn') }}</span>
              <span class="text-xs text-quiet">{{ t('admin.roles.userCount', r.user_count) }}</span>
            </div>
            <p v-if="r.description" class="text-sm text-quiet mt-1 [unicode-bidi:plaintext] rtl:text-right">{{ r.description }}</p>
            <div class="flex flex-wrap gap-1.5 mt-3">
              <span v-if="r.sections.length === 0" class="text-xs text-quiet">{{ t('admin.roles.noAccess') }}</span>
              <span v-for="s in r.sections" :key="s" class="text-xs font-medium px-2 py-0.5 rounded-md bg-navy/8 text-navy">
                {{ sectionLabel(s) }}
              </span>
            </div>
          </div>
          <div v-if="!r.is_system" class="flex items-center gap-1 shrink-0">
            <button v-tooltip.top="t('admin.common.edit')" @click="openEdit(r)" :aria-label="t('admin.common.edit')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg flex items-center justify-center text-quiet hover:text-navy hover:bg-navy/8 transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
            </button>
            <button v-tooltip.top="t('admin.common.delete')" @click="deleteTarget = r" :aria-label="t('admin.common.delete')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
            </button>
          </div>
          <span v-else class="text-quiet shrink-0" :title="t('admin.roles.builtInHint')">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </span>
        </div>
      </div>
    </div>

    <!-- Editor modal -->
    <div v-if="editing" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="editing = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
        <h3 class="font-semibold text-heading mb-4">{{ editing.id ? t('admin.roles.editRole') : t('admin.roles.newRole') }}</h3>

        <div class="space-y-4">
          <div v-if="!editing.id">
            <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.roles.nameHint') }}</label>
            <input :aria-label="t('admin.roles.roleName')" v-model="editing.name" type="text" dir="ltr" :placeholder="t('admin.roles.namePlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <div>
            <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.roles.label') }}</label>
            <input :aria-label="t('admin.roles.roleLabel')" v-model="editing.label" type="text" :placeholder="t('admin.roles.labelPlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <div>
            <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.common.description') }}</label>
            <input :aria-label="t('admin.common.description')" v-model="editing.description" type="text" :placeholder="t('admin.roles.descriptionPlaceholder')"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <div>
            <label class="block text-xs font-medium text-quiet mb-2">{{ t('admin.roles.sectionAccess') }}</label>
            <div class="grid grid-cols-2 gap-2">
              <label v-for="s in sections" :key="s.key" class="flex items-center gap-2 text-sm text-body border border-divider rounded-lg px-3 py-2 cursor-pointer hover:bg-page min-h-11">
                <input type="checkbox" :value="s.key" v-model="editing.sections" class="accent-navy" />
                {{ s.label }}
              </label>
            </div>
          </div>
        </div>

        <div class="flex gap-3 mt-6">
          <button @click="editing = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving || (!editing.id && !validName)" @click="save"
            class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ saving ? t('admin.common.saving') : (editing.id ? t('admin.roles.saveChanges') : t('admin.roles.createRole')) }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.roles.deleteTitle') }}</h3>
        <i18n-t keypath="admin.roles.deleteBody" tag="p" class="text-sm text-quiet mb-5">
          <template #name>"<strong>{{ deleteTarget.label || deleteTarget.name }}</strong>"</template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="saving" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ saving ? t('admin.common.deleting') : t('admin.common.delete') }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, computed, onMounted } from 'vue'
import { adminApi } from '@/api/admin'

const { t } = useI18n()

const roles = ref([])
const sections = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const saving = ref(false)

const editing = ref(null)        // { id?, name, label, description, sections: [] }
const deleteTarget = ref(null)

const validName = computed(() => /^[a-z0-9][a-z0-9_-]{1,49}$/.test((editing.value?.name || '').trim()))

function sectionLabel(key) {
  return sections.value.find(s => s.key === key)?.label || key
}

function openCreate() {
  editing.value = { name: '', label: '', description: '', sections: [] }
}
function openEdit(r) {
  editing.value = { id: r.id, name: r.name, label: r.label, description: r.description, sections: [...r.sections] }
}

function apiError(e, fallback) {
  return e?.response?.data?.name || e?.response?.data?.detail || fallback
}

async function save() {
  saving.value = true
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
    actionError.value = apiError(e, t('admin.roles.saveError'))
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  saving.value = true
  try {
    await adminApi.deleteRole(deleteTarget.value.id)
    roles.value = roles.value.filter(r => r.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch (e) {
    actionError.value = apiError(e, t('admin.roles.deleteError'))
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
