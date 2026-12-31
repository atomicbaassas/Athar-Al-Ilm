<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.users.title')" :description="t('admin.users.description')" />

    <!-- Toolbar -->
    <div v-if="!loading && users.length > 0" class="flex flex-wrap gap-3">
      <SearchBox v-model="searchQuery" :label="t('admin.users.search')" :placeholder="t('admin.users.searchPlaceholder')" />
      <select :aria-label="t('admin.users.role')" v-model="roleFilter" class="athar-control w-auto flex-1 sm:flex-none">
        <option value="">{{ t('admin.users.allRoles') }}</option>
        <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
      </select>
      <select :aria-label="t('admin.common.status')" v-model="statusFilter" class="athar-control w-auto flex-1 sm:flex-none">
        <option value="all">{{ t('admin.users.allStatus') }}</option>
        <option value="active">{{ t('admin.common.active') }}</option>
        <option value="inactive">{{ t('admin.users.deactivated') }}</option>
      </select>
      <select :aria-label="t('admin.users.sort')" v-model="sortBy" class="athar-control w-auto flex-1 sm:flex-none">
        <option value="newest">{{ t('admin.users.newest') }}</option>
        <option value="name">{{ t('admin.users.nameAz') }}</option>
        <option value="lessons">{{ t('admin.users.mostLessons') }}</option>
        <option value="streak">{{ t('admin.users.longestStreak') }}</option>
      </select>
    </div>

    <AdminList
      :count="paged.length"
      :loading="loading"
      :error="error"
      :empty-title="t('admin.users.emptyTitle')"
      :empty-text="t('admin.users.emptyDescription')"
      :filtered="users.length > 0"
      :no-match-title="t('admin.users.noMatchTitle')"
      :no-match-text="t('admin.users.noMatchDescription')"
      :clear-label="t('admin.users.clearFilters')"
      @clear="clearFilters"
    >
      <AdminRow v-for="u in paged" :key="u.id" :title="u.full_name || u.username" :subtitle="u.email" :to="{ name: 'admin-user-detail', params: { id: u.id } }">
        <template #lead>{{ (u.full_name || u.email).charAt(0).toUpperCase() }}</template>
        <template #badges>
          <AdminPill>{{ roleLabel(u.role) }}</AdminPill>
          <AdminPill v-if="!u.is_active" tone="note">{{ t('admin.users.off') }}</AdminPill>
        </template>
        <template #side>
          <span>{{ t('admin.common.lessons') }}: {{ u.lessons_completed }}</span>
          <span>{{ t('admin.users.streak') }}: {{ u.current_streak }}</span>
          <span class="hidden lg:inline">{{ t('admin.users.lastActive') }}: {{ formatDate(u.last_activity || u.last_login) }}</span>
        </template>
        <template #menu>
          <AdminMenuItem icon="pi-id-card" @click="startRole(u)">{{ t('admin.users.changeRole') }}</AdminMenuItem>
          <AdminMenuItem :icon="u.is_active ? 'pi-ban' : 'pi-check-circle'" @click="toggleActive(u)">
            {{ u.is_active ? t('admin.users.deactivate') : t('admin.users.activate') }}
          </AdminMenuItem>
          <AdminMenuItem icon="pi-key" @click="startPassword(u)">{{ t('admin.users.resetPassword') }}</AdminMenuItem>
          <AdminMenuItem icon="pi-trash" danger @click="deleteTarget = u">{{ t('admin.common.delete') }}</AdminMenuItem>
        </template>
      </AdminRow>
    </AdminList>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex items-center justify-center gap-3">
      <button type="button" class="athar-btn-secondary" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">{{ t('admin.users.prev') }}</button>
      <span class="text-sm text-quiet">{{ t('admin.users.page', { n: currentPage, total: totalPages }) }}</span>
      <button type="button" class="athar-btn-secondary" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">{{ t('admin.common.next') }}</button>
    </div>

    <AppDialog v-if="roleTarget" :title="t('admin.users.changeRole')" :close-label="t('admin.common.close')" :guard="roleForm" @close="roleTarget = null">
      <p class="mb-3 text-sm text-body">{{ roleTarget.email }}</p>
      <select v-model="roleForm.role" :aria-label="t('admin.users.roleFor', { email: roleTarget.email })" class="athar-control">
        <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
        <option v-if="!roleOptions.some(r => r.name === roleTarget.role)" :value="roleTarget.role">{{ roleTarget.role }}</option>
      </select>
      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="saving" @click="changeRole">
          {{ saving ? t('admin.common.saving') : t('admin.common.save') }}
        </button>
      </template>
    </AppDialog>

    <AppDialog v-if="passwordTarget" :title="t('admin.users.resetPassword')" :close-label="t('admin.common.close')" :guard="passwordForm" @close="passwordTarget = null">
      <i18n-t keypath="admin.users.passwordFor" tag="p" scope="global" class="mb-3 text-sm text-body">
        <template #email><strong>{{ passwordTarget.email }}</strong></template>
      </i18n-t>
      <input :aria-label="t('admin.users.newPassword')" v-model="passwordForm.password" type="text" :placeholder="t('admin.users.newPasswordPlaceholder')" class="athar-control" />
      <template #actions="{ close }">
        <p v-if="formError" role="alert" class="me-auto text-sm text-danger">{{ formError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="passwordForm.password.length < 8 || saving" @click="doResetPassword">
          {{ saving ? t('admin.common.saving') : t('admin.users.setPassword') }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.users.deleteTitle')" :busy="saving" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.users.deleteBody" tag="p" scope="global">
        <template #email><strong>{{ deleteTarget.email }}</strong></template>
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
import SearchBox from '@/components/common/SearchBox.vue'
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/datetime'

const { t } = useI18n()

const users = ref([])
const roles = ref([])
const loading = ref(true)
const error = ref('')
const formError = ref('')
const saving = ref(false)

const roleTarget = ref(null)
const roleForm = reactive({ role: '' })
const passwordTarget = ref(null)
const passwordForm = reactive({ password: '' })
const deleteTarget = ref(null)

const searchQuery  = ref('')
const roleFilter   = ref('')
const statusFilter = ref('all')
const sortBy       = ref('newest')
const currentPage  = ref(1)
const pageSize     = 15

function clearFilters() {
  searchQuery.value = ''
  roleFilter.value = ''
  statusFilter.value = 'all'
  sortBy.value = 'newest'
  currentPage.value = 1
}

const roleOptions = computed(() =>
  roles.value.length
    ? roles.value.map(r => ({ name: r.name, label: r.label || r.name }))
    : [...new Set(users.value.map(u => u.role))].map(n => ({ name: n, label: n }))
)

const filtered = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return users.value.filter(u => {
    if (q && !`${u.full_name || ''} ${u.email} ${u.username}`.toLowerCase().includes(q)) return false
    if (roleFilter.value && u.role !== roleFilter.value) return false
    if (statusFilter.value === 'active' && !u.is_active) return false
    if (statusFilter.value === 'inactive' && u.is_active) return false
    return true
  })
})

const sorted = computed(() => {
  const arr = [...filtered.value]
  switch (sortBy.value) {
    case 'name':    return arr.sort((a, b) => (a.full_name || a.email).localeCompare(b.full_name || b.email))
    case 'lessons': return arr.sort((a, b) => b.lessons_completed - a.lessons_completed)
    case 'streak':  return arr.sort((a, b) => b.current_streak - a.current_streak)
    default:        return arr.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
  }
})

const totalPages = computed(() => Math.max(1, Math.ceil(sorted.value.length / pageSize)))
const paged = computed(() => sorted.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize))

watch([searchQuery, roleFilter, statusFilter, sortBy], () => { currentPage.value = 1 })
watch(totalPages, (tp) => { if (currentPage.value > tp) currentPage.value = tp })
function goToPage(p) { currentPage.value = Math.min(Math.max(1, p), totalPages.value) }

function apiError(e, fallback) {
  return e?.response?.data?.role || e?.response?.data?.is_active || e?.response?.data?.detail || fallback
}

function roleLabel(name) {
  return roleOptions.value.find(r => r.name === name)?.label || name
}

function startRole(u) {
  roleForm.role = u.role
  formError.value = ''
  roleTarget.value = u
}

async function changeRole() {
  const u = roleTarget.value
  if (roleForm.role === u.role) { roleTarget.value = null; return }
  saving.value = true
  formError.value = ''
  try {
    await adminApi.updateUser(u.id, { role: roleForm.role })
    u.role = roleForm.role
    roleTarget.value = null
  } catch (e) {
    formError.value = apiError(e, t('admin.users.roleError'))
  } finally {
    saving.value = false
  }
}

async function toggleActive(u) {
  const prev = u.is_active
  error.value = ''
  u.is_active = !prev
  try {
    await adminApi.updateUser(u.id, { is_active: u.is_active })
  } catch (e) {
    u.is_active = prev
    error.value = apiError(e, t('admin.users.statusError'))
  }
}

function startPassword(u) {
  passwordForm.password = ''
  formError.value = ''
  passwordTarget.value = u
}

async function doResetPassword() {
  saving.value = true
  formError.value = ''
  try {
    await adminApi.setUserPassword(passwordTarget.value.id, passwordForm.password)
    passwordTarget.value = null
  } catch (e) {
    formError.value = apiError(e, t('admin.users.passwordError'))
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  saving.value = true
  error.value = ''
  try {
    await adminApi.deleteUser(deleteTarget.value.id)
    users.value = users.value.filter(u => u.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch (e) {
    error.value = apiError(e, t('admin.users.deleteError'))
    deleteTarget.value = null
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  try {
    users.value = await adminApi.listUsers()
    try { roles.value = await adminApi.listRoles() } catch { /* role list optional */ }
  } catch {
    error.value = t('admin.users.loadError')
  } finally {
    loading.value = false
  }
})
</script>
