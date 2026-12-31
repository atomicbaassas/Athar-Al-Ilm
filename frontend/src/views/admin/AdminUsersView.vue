<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.users.title')" :description="t('admin.users.description')" />

    <!-- Action error banner -->
    <div v-if="actionError" class="bg-danger-bg border border-danger/40 text-danger px-5 py-3 rounded-xl text-sm mb-6 flex items-start justify-between gap-3">
      <span>{{ actionError }}</span>
      <button @click="actionError = ''" class="text-danger shrink-0">✕</button>
    </div>

    <!-- Load error -->
    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">
      {{ error }}
    </div>

    <!-- Toolbar -->
    <div v-if="!loading && users.length > 0" class="mb-6 flex flex-col lg:flex-row gap-3">
      <div class="relative flex-1">
        <svg class="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-quiet pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8"/><path stroke-linecap="round" stroke-width="2" d="m21 21-4.35-4.35"/>
        </svg>
        <input
          :aria-label="t('admin.users.search')" v-model="searchQuery"
          type="search"
          :placeholder="t('admin.users.searchPlaceholder')"
          class="w-full border border-divider rounded-xl ps-9 pe-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
        />
      </div>
      <select :aria-label="t('admin.users.role')" v-model="roleFilter" class="border border-divider rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
        <option value="">{{ t('admin.users.allRoles') }}</option>
        <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
      </select>
      <select :aria-label="t('admin.common.status')" v-model="statusFilter" class="border border-divider rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
        <option value="all">{{ t('admin.users.allStatus') }}</option>
        <option value="active">{{ t('admin.common.active') }}</option>
        <option value="inactive">{{ t('admin.users.deactivated') }}</option>
      </select>
      <select :aria-label="t('admin.users.sort')" v-model="sortBy" class="border border-divider rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
        <option value="newest">{{ t('admin.users.newest') }}</option>
        <option value="name">{{ t('admin.users.nameAz') }}</option>
        <option value="lessons">{{ t('admin.users.mostLessons') }}</option>
        <option value="streak">{{ t('admin.users.longestStreak') }}</option>
      </select>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-2 animate-pulse">
      <div v-for="n in 8" :key="n" class="bg-panel rounded-xl h-14" />
    </div>

    <EmptyState
      v-else-if="users.length === 0"
      :title="t('admin.users.emptyTitle')"
      :description="t('admin.users.emptyDescription')"
    />
    <EmptyState
      v-else-if="sorted.length === 0"
      :title="t('admin.users.noMatchTitle')"
      :description="t('admin.users.noMatchDescription')"
      :clear-label="t('admin.users.clearFilters')"
      @clear="clearFilters"
    />

    <!-- Table -->
    <div v-else class="bg-white border border-divider rounded-2xl overflow-x-auto shadow-sm">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
            <th class="px-5 py-3 text-start font-medium">{{ t('admin.users.user') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('admin.users.role') }}</th>
            <th class="px-4 py-3 text-center font-medium">{{ t('admin.common.status') }}</th>
            <th class="px-4 py-3 text-end font-medium hidden md:table-cell">{{ t('admin.common.lessons') }}</th>
            <th class="px-4 py-3 text-end font-medium hidden lg:table-cell">{{ t('admin.users.streak') }}</th>
            <th class="px-4 py-3 text-end font-medium hidden lg:table-cell">{{ t('admin.users.lastActive') }}</th>
            <th class="px-4 py-3 text-end font-medium w-px">{{ t('admin.users.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in paged" :key="u.id" class="border-b border-divider last:border-0 hover:bg-page transition-colors">
            <!-- User -->
            <td class="px-5 py-3">
              <RouterLink :to="{ name: 'admin-user-detail', params: { id: u.id } }" class="flex items-center gap-3 group">
                <span class="w-8 h-8 rounded-full bg-navy/15 text-navy text-xs font-semibold flex items-center justify-center shrink-0">
                  {{ (u.full_name || u.email).charAt(0).toUpperCase() }}
                </span>
                <span class="min-w-0">
                  <span class="block font-medium text-heading truncate group-hover:text-navy transition-colors">{{ u.full_name || u.username }}</span>
                  <span class="block text-xs text-quiet truncate">{{ u.email }}</span>
                </span>
              </RouterLink>
            </td>
            <!-- Role -->
            <td class="px-4 py-3">
              <select
                :value="u.role"
                :aria-label="t('admin.users.roleFor', { email: u.email })" @change="changeRole(u, $event.target.value)"
                class="border border-divider rounded-lg px-2 py-2 text-xs bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 max-w-[10rem] min-h-11"
              >
                <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
                <option v-if="!roleOptions.some(r => r.name === u.role)" :value="u.role">{{ u.role }}</option>
              </select>
            </td>
            <!-- Status -->
            <td class="px-4 py-3 text-center">
              <button v-tooltip.top="u.is_active ? t('admin.users.clickDeactivate') : t('admin.users.clickActivate')"
                @click="toggleActive(u)"
                class="inline-flex items-center gap-1.5 text-xs font-semibold px-3 min-h-11 rounded-full transition-colors"
                :class="u.is_active ? 'bg-navy text-on-navy hover:bg-navy/90' : 'bg-panel text-quiet hover:bg-divider'"
                :aria-label="u.is_active ? `${t('admin.common.active')}. ${t('admin.users.clickDeactivate')}` : `${t('admin.users.off')}. ${t('admin.users.clickActivate')}`"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="u.is_active ? 'bg-highlight' : 'bg-field'" />
                {{ u.is_active ? t('admin.common.active') : t('admin.users.off') }}
              </button>
            </td>
            <td class="px-4 py-3 text-end text-body hidden md:table-cell">{{ u.lessons_completed }}</td>
            <td class="px-4 py-3 text-end text-body hidden lg:table-cell">{{ u.current_streak }}</td>
            <td class="px-4 py-3 text-end text-quiet text-xs hidden lg:table-cell">{{ formatDate(u.last_activity || u.last_login) }}</td>
            <!-- Actions -->
            <td class="px-4 py-3">
              <div class="flex items-center justify-end gap-1">
                <button v-tooltip.top="t('admin.users.resetPassword')" @click="passwordTarget = u" :aria-label="t('admin.users.resetPassword')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg flex items-center justify-center text-quiet hover:text-navy hover:bg-navy/8 transition-colors">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </button>
                <button v-tooltip.top="t('admin.users.deleteUser')" @click="deleteTarget = u" :aria-label="t('admin.users.deleteUser')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex items-center justify-center gap-1.5 mt-6">
      <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1"
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11">{{ t('admin.users.prev') }}</button>
      <span class="text-sm text-quiet px-2">{{ t('admin.users.page', { n: currentPage, total: totalPages }) }}</span>
      <button @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages"
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11">{{ t('admin.common.next') }}</button>
    </div>

    <!-- Reset password modal -->
    <div v-if="passwordTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="passwordTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.users.resetPassword') }}</h3>
        <i18n-t keypath="admin.users.passwordFor" tag="p" class="text-sm text-quiet mb-4">
          <template #email><strong>{{ passwordTarget.email }}</strong></template>
        </i18n-t>
        <input :aria-label="t('admin.users.newPassword')" v-model="newPassword" type="text" :placeholder="t('admin.users.newPasswordPlaceholder')"
          class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        <div class="flex gap-3">
          <button @click="passwordTarget = null; newPassword = ''" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="newPassword.length < 8 || saving" @click="doResetPassword"
            class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ saving ? t('admin.common.saving') : t('admin.users.setPassword') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.users.deleteTitle') }}</h3>
        <i18n-t keypath="admin.users.deleteBody" tag="p" class="text-sm text-quiet mb-5">
          <template #email><strong>{{ deleteTarget.email }}</strong></template>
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
import { ref, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { formatDate } from '@/utils/datetime'
import EmptyState from '@/components/common/EmptyState.vue'

const { t } = useI18n()

const users = ref([])
const roles = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const saving = ref(false)

const passwordTarget = ref(null)
const newPassword = ref('')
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

async function changeRole(u, newRole) {
  if (newRole === u.role) return
  const prev = u.role
  u.role = newRole
  try {
    await adminApi.updateUser(u.id, { role: newRole })
  } catch (e) {
    u.role = prev
    actionError.value = apiError(e, t('admin.users.roleError'))
  }
}

async function toggleActive(u) {
  const prev = u.is_active
  u.is_active = !prev
  try {
    await adminApi.updateUser(u.id, { is_active: u.is_active })
  } catch (e) {
    u.is_active = prev
    actionError.value = apiError(e, t('admin.users.statusError'))
  }
}

async function doResetPassword() {
  saving.value = true
  try {
    await adminApi.setUserPassword(passwordTarget.value.id, newPassword.value)
    passwordTarget.value = null
    newPassword.value = ''
  } catch (e) {
    actionError.value = apiError(e, t('admin.users.passwordError'))
  } finally {
    saving.value = false
  }
}

async function doDelete() {
  saving.value = true
  try {
    await adminApi.deleteUser(deleteTarget.value.id)
    users.value = users.value.filter(u => u.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch (e) {
    actionError.value = apiError(e, t('admin.users.deleteError'))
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
