<template>
  <!-- Pattern: Detail / Record -->
  <PageShell class="space-y-8" width="detail">

    <div v-if="loading" class="space-y-4 animate-pulse">
      <div class="bg-panel rounded-2xl h-28" />
      <div class="bg-panel rounded-2xl h-40" />
    </div>

    <div v-else-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm">{{ error }}</div>

    <template v-else-if="user">
      <div v-if="actionError" class="bg-danger-bg border border-danger/40 text-danger px-5 py-3 rounded-xl text-sm mb-5 flex items-start justify-between gap-3">
        <span>{{ actionError }}</span>
        <button @click="actionError = ''" class="text-danger shrink-0">✕</button>
      </div>

      <AdminPageHeader :title="user.full_name || user.username" :description="`${user.email} · @${user.username}`" />

      <div class="athar-card">
        <div class="flex items-start gap-4">
          <span class="w-14 h-14 rounded-2xl bg-navy/15 text-navy text-xl font-semibold flex items-center justify-center shrink-0">
            {{ (user.full_name || user.email).charAt(0).toUpperCase() }}
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2 mt-2 text-xs">
              <span class="px-2 py-0.5 rounded-md bg-navy/10 text-navy font-semibold capitalize">{{ user.role }}</span>
              <span class="px-2 py-0.5 rounded-md font-semibold" :class="user.is_active ? 'bg-navy text-on-navy' : 'bg-panel text-quiet'">
                {{ user.is_active ? t('admin.common.active') : t('admin.users.deactivated') }}
              </span>
              <span class="text-quiet">{{ t('admin.users.joined', { date: formatDate(user.created_at) }) }}</span>
              <span class="text-quiet">· {{ t('admin.users.lastLogin', { date: formatDate(user.last_login) }) }}</span>
            </div>
          </div>
        </div>

        <!-- Quick stats -->
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          <div class="bg-page rounded-xl px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.lessons_completed }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.lessonsDone') }}</p>
          </div>
          <div class="bg-page rounded-xl px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.current_streak }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.currentStreak') }}</p>
          </div>
          <div class="bg-page rounded-xl px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.longest_streak }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.longestStreak') }}</p>
          </div>
          <div class="bg-page rounded-xl px-4 py-3">
            <p class="text-2xl font-semibold text-heading">{{ user.enrolled_tracks.length }}</p>
            <p class="text-xs text-quiet">{{ t('admin.users.enrolledTracks') }}</p>
          </div>
        </div>
      </div>

      <!-- Management controls -->
      <div class="athar-card">
        <h2 class="font-semibold text-heading mb-4">{{ t('admin.users.manage') }}</h2>
        <div class="flex flex-wrap items-center gap-3">
          <label class="text-sm text-quiet">{{ t('admin.users.role') }}
            <select :value="user.role" :aria-label="t('admin.users.role')" @change="changeRole($event.target.value)"
              class="ms-2 border border-divider rounded-lg px-3 py-2 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
              <option v-for="r in roleOptions" :key="r.name" :value="r.name">{{ r.label }}</option>
              <option v-if="!roleOptions.some(r => r.name === user.role)" :value="user.role">{{ user.role }}</option>
            </select>
          </label>
          <button @click="toggleActive"
            class="text-sm font-semibold px-4 py-2 rounded-xl transition-colors min-h-11"
            :class="user.is_active ? 'bg-panel text-body hover:bg-divider' : 'bg-navy text-on-navy hover:bg-navy'">
            {{ user.is_active ? t('admin.users.deactivate') : t('admin.users.activate') }}
          </button>
          <button @click="showPassword = true" class="text-sm font-semibold px-4 py-2 rounded-xl bg-navy hover:bg-navy/90 text-white transition-colors min-h-11">{{ t('admin.users.resetPassword') }}</button>
          <button @click="showDelete = true" class="text-sm font-semibold px-4 py-2 rounded-xl border border-danger/40 text-danger hover:bg-danger-bg transition-colors ms-auto min-h-11">{{ t('admin.users.deleteUser') }}</button>
        </div>
      </div>

      <div class="grid lg:grid-cols-2 gap-4">
        <!-- Per-track progress -->
        <div class="athar-card">
          <h2 class="font-semibold text-heading mb-4">{{ t('admin.users.progressByTrack') }}</h2>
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
          <h2 class="font-semibold text-heading mb-4">{{ t('admin.users.recentActivity') }}</h2>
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

    <!-- Reset password modal -->
    <div v-if="showPassword" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="showPassword = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.users.resetPassword') }}</h3>
        <i18n-t keypath="admin.users.passwordFor" tag="p" class="text-sm text-quiet mb-4">
          <template #email><strong>{{ user.email }}</strong></template>
        </i18n-t>
        <input :aria-label="t('admin.users.newPassword')" v-model="newPassword" type="text" :placeholder="t('admin.users.newPasswordPlaceholder')"
          class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        <div class="flex gap-3">
          <button @click="showPassword = false; newPassword = ''" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
          <button :disabled="newPassword.length < 8 || saving" @click="doResetPassword"
            class="flex-1 px-4 py-2.5 bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ saving ? t('admin.common.saving') : t('admin.users.setPassword') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Delete modal -->
    <div v-if="showDelete" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="showDelete = false">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">{{ t('admin.users.deleteTitle') }}</h3>
        <i18n-t keypath="admin.users.deleteBody" tag="p" class="text-sm text-quiet mb-5">
          <template #email><strong>{{ user.email }}</strong></template>
        </i18n-t>
        <div class="flex gap-3">
          <button @click="showDelete = false" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">{{ t('admin.common.cancel') }}</button>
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
