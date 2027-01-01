<template>
  <!-- Pattern: Detail / Record -->
  <PageShell class="space-y-8" width="detail">

    <div v-if="loading" class="space-y-4 animate-pulse">
      <div class="bg-panel rounded-card h-28" />
      <div class="bg-panel rounded-card h-40" />
    </div>

    <div v-else-if="error" role="alert" class="rounded-card border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{{ error }}</div>

    <template v-else-if="user">
      <div v-if="actionError" role="alert" class="flex items-center justify-between gap-3 rounded-card border border-danger/40 bg-danger-bg px-5 py-2 text-sm text-danger">
        <span>{{ actionError }}</span>
        <button type="button" :aria-label="t('admin.common.close')" @click="actionError = ''" class="h-11 w-11 shrink-0 text-danger"><i class="pi pi-times" aria-hidden="true" /></button>
      </div>

      <AdminPageHeader :title="user.full_name || user.username" :description="`${user.email} · @${user.username}`" />

      <div class="athar-card">
        <div class="flex items-start gap-4">
          <span class="w-14 h-14 rounded-control bg-navy/15 text-navy text-xl font-semibold flex items-center justify-center shrink-0">
            {{ (user.full_name || user.email).charAt(0).toUpperCase() }}
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <AdminPill><span class="capitalize">{{ user.role }}</span></AdminPill>
              <AdminPill :tone="user.is_active ? 'on' : 'off'">
                {{ user.is_active ? t('admin.common.active') : t('admin.users.deactivated') }}
              </AdminPill>
              <span class="text-quiet">{{ t('admin.users.joined', { date: formatDate(user.created_at) }) }}</span>
              <span class="text-quiet">· {{ t('admin.users.lastLogin', { date: formatDate(user.last_login) }) }}</span>
            </div>
          </div>
        </div>

        <!-- Quick stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div class="bg-page rounded-control px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.lessons_completed }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.lessonsDone') }}</p>
          </div>
          <div class="bg-page rounded-control px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.current_streak }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.currentStreak') }}</p>
          </div>
          <div class="bg-page rounded-control px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.longest_streak }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.longestStreak') }}</p>
          </div>
          <div class="bg-page rounded-control px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.enrolled_tracks.length }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.enrolledTracks') }}</p>
          </div>
        </div>
      </div>

      <!-- Management controls -->
      <div class="athar-card">
        <h2 class="font-semibold text-heading mb-3">{{ t('admin.users.manage') }}</h2>
        <div class="flex flex-wrap items-center gap-3">
          <label class="inline-flex items-center gap-2 text-sm text-body">{{ t('admin.users.role') }}
            <select :value="user.role" :aria-label="t('admin.users.role')" @change="changeRole($event.target.value)" class="athar-control w-auto">
              <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
              <option v-if="!roleOptions.some(r => r.name === user.role)" :value="user.role">{{ user.role }}</option>
            </select>
          </label>
          <button type="button" @click="toggleActive" class="athar-btn-secondary">
            {{ user.is_active ? t('admin.users.deactivate') : t('admin.users.activate') }}
          </button>
          <button type="button" @click="openPassword" class="athar-btn-primary">{{ t('admin.users.resetPassword') }}</button>
          <button type="button" @click="showDelete = true" class="athar-btn-danger ms-auto">{{ t('admin.users.deleteUser') }}</button>
        </div>
      </div>

      <div class="grid lg:grid-cols-2 gap-4">
        <!-- Per-track progress -->
        <div class="athar-card">
          <h2 class="font-semibold text-heading mb-3">{{ t('admin.users.progressByTrack') }}</h2>
          <div v-if="tracks.length === 0" class="text-sm text-quiet py-6 text-center">{{ t('admin.users.noCompleted') }}</div>
          <ul v-else class="space-y-3">
            <li v-for="row in tracks" :key="row.track_slug" class="flex items-center justify-between text-sm">
              <span class="font-mono text-xs text-body truncate">{{ row.track_slug }}</span>
              <span class="text-quiet">{{ t('admin.users.lessonCount', row.completed_lessons) }}</span>
            </li>
          </ul>
        </div>

        <!-- Activity timeline -->
        <div class="athar-card">
          <h2 class="font-semibold text-heading mb-3">{{ t('admin.users.recentActivity') }}</h2>
          <div v-if="events.length === 0" class="text-sm text-quiet py-6 text-center">{{ t('admin.users.noActivity') }}</div>
          <ol v-else class="relative border-s border-divider ms-2 space-y-4">
            <li v-for="(e, i) in events" :key="i" class="ms-4">
              <span class="absolute -start-1.5 w-3 h-3 rounded-full" :class="eventColor(e.type)" />
              <p class="text-sm text-heading">{{ eventLabel(e) }}</p>
              <p class="text-xs text-quiet">{{ formatDateTime(e.at) }}</p>
            </li>
          </ol>
        </div>
      </div>
    </template>

    <AppDialog
      v-if="showPassword"
      :title="t('admin.users.resetPassword')"
      :close-label="t('admin.common.close')"
      :guard="{ newPassword }"
      @close="closePassword"
    >
      <i18n-t keypath="admin.users.passwordFor" tag="p" class="text-sm text-body mb-3">
        <template #email><strong>{{ user.email }}</strong></template>
      </i18n-t>
      <input :aria-label="t('admin.users.newPassword')" v-model="newPassword" type="text" :placeholder="t('admin.users.newPasswordPlaceholder')" class="athar-control" />
      <template #actions="{ close }">
        <p v-if="actionError" role="alert" class="me-auto text-sm text-danger">{{ actionError }}</p>
        <button type="button" class="athar-btn-secondary" @click="close">{{ t('admin.common.cancel') }}</button>
        <button type="button" class="athar-btn-primary" :disabled="newPassword.length < 8 || saving" @click="doResetPassword">
          {{ saving ? t('admin.common.saving') : t('admin.users.setPassword') }}
        </button>
      </template>
    </AppDialog>

    <ConfirmDelete v-if="showDelete" :title="t('admin.users.deleteTitle')" :busy="saving" @close="showDelete = false" @confirm="doDelete">
      <i18n-t keypath="admin.users.deleteBody" tag="p">
        <template #email><strong>{{ user.email }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

  </PageShell>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import AdminPill from '@/components/admin/AdminPill.vue'
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import AppDialog from '@/components/common/AppDialog.vue'
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { adminApi } from '@/api/admin'
import { formatDate, formatDateTime } from '@/utils/datetime'

const route = useRoute()
const router = useRouter()
const id = route.params.id
const { t } = useI18n()

const user = ref(null)
const events = ref([])
const tracks = ref([])
const roles = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const saving = ref(false)

const showPassword = ref(false)
const newPassword = ref('')
const showDelete = ref(false)

const roleOptions = computed(() => roles.value.map(r => ({ name: r.name, label: r.label || r.name })))

function eventColor(type) {
  return {
    lesson_completed: 'bg-navy',
    quiz_attempt: 'bg-navy',
    login: 'bg-highlight',
    registered: 'bg-navy',
  }[type] || 'bg-field'
}
function eventLabel(e) {
  if (e.type === 'lesson_completed') return t('admin.users.eventCompleted', { lesson: e.lesson_slug })
  if (e.type === 'quiz_attempt') return t(e.is_correct ? 'admin.users.eventQuizCorrect' : 'admin.users.eventQuizIncorrect', { lesson: e.lesson_slug })
  if (e.type === 'login') return t('admin.users.eventLogin')
  if (e.type === 'registered') return t('admin.users.eventRegistered')
  return e.type
}

function apiError(e, fallback) {
  return e?.response?.data?.role || e?.response?.data?.is_active || e?.response?.data?.detail || fallback
}

async function changeRole(newRole) {
  if (newRole === user.value.role) return
  const prev = user.value.role
  user.value.role = newRole
  try { await adminApi.updateUser(id, { role: newRole }) }
  catch (e) { user.value.role = prev; actionError.value = apiError(e, t('admin.users.roleError')) }
}

async function toggleActive() {
  const prev = user.value.is_active
  user.value.is_active = !prev
  try { await adminApi.updateUser(id, { is_active: user.value.is_active }) }
  catch (e) { user.value.is_active = prev; actionError.value = apiError(e, t('admin.users.statusError')) }
}

function openPassword() {
  actionError.value = ''
  showPassword.value = true
}

function closePassword() {
  showPassword.value = false
  newPassword.value = ''
}

async function doResetPassword() {
  saving.value = true
  try {
    await adminApi.setUserPassword(id, newPassword.value)
    showPassword.value = false
    newPassword.value = ''
  } catch (e) { actionError.value = apiError(e, t('admin.users.passwordError')) }
  finally { saving.value = false }
}

async function doDelete() {
  saving.value = true
  try {
    await adminApi.deleteUser(id)
    router.push({ name: 'admin-users' })
  } catch (e) { actionError.value = apiError(e, t('admin.users.deleteError')); showDelete.value = false }
  finally { saving.value = false }
}

onMounted(async () => {
  try {
    user.value = await adminApi.getUser(id)
    const activity = await adminApi.getUserActivity(id)
    events.value = activity.events || []
    tracks.value = activity.tracks || []
    try { roles.value = await adminApi.listRoles() } catch { /* optional */ }
  } catch {
    error.value = t('admin.users.loadUserError')
  } finally {
    loading.value = false
  }
})
</script>
