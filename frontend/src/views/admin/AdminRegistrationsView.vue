<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader :title="t('admin.registrations.title')" :description="t('admin.registrations.description')">
      <template #actions>
        <button
          v-if="registrations.length"
          type="button"
          @click="exportCsv"
          class="athar-btn-secondary"
        >
          <i class="pi pi-download" aria-hidden="true" />
          {{ t('admin.registrations.exportCsv') }}
        </button>
      </template>
    </AdminPageHeader>

    <p v-if="error" role="alert" class="rounded-[14px] border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{{ error }}</p>

    <!-- Event settings (powers the public /launch page) -->
    <details class="rounded-[14px] border border-divider bg-card" open>
      <summary class="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer select-none">
        <div>
          <h2 class="font-semibold text-heading">{{ t('admin.registrations.eventSettings') }}</h2>
          <i18n-t keypath="admin.registrations.eventHelp" tag="p" class="text-xs text-quiet mt-0.5" scope="global">
            <template #path><span class="font-mono" dir="ltr">/launch</span></template>
          </i18n-t>
        </div>
        <span v-if="settingsSaved" class="text-xs text-heading font-semibold shrink-0">{{ t('admin.common.saved') }} ✓</span>
      </summary>
      <div class="px-5 pb-5 grid sm:grid-cols-2 gap-4 border-t border-divider pt-5">
        <div>
          <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.registrations.dateTime') }}</label>
          <input :aria-label="t('admin.registrations.dateTimeAria')" v-model="settingsForm.datetime" type="datetime-local"
            class="athar-control" />
        </div>
        <div>
          <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.registrations.timezone') }}</label>
          <select :aria-label="t('admin.registrations.timezoneAria')" v-model="settingsForm.offset"
            class="athar-control">
            <option v-for="o in offsetOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.registrations.headline') }}</label>
          <input :aria-label="t('admin.registrations.headline')" v-model="settingsForm.headline" type="text" maxlength="120"
            class="athar-control" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-quiet mb-1">{{ t('admin.registrations.intro') }}</label>
          <textarea :aria-label="t('admin.registrations.intro')" v-model="settingsForm.intro" rows="3"
            class="athar-control py-3 resize-none"></textarea>
        </div>
        <div class="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button @click="saveSettings" :disabled="savingSettings"
            class="athar-btn-primary">
            {{ savingSettings ? t('admin.common.saving') : t('admin.registrations.saveEvent') }}
          </button>
          <i18n-t keypath="admin.registrations.preview" tag="span" class="text-xs text-quiet" scope="global">
            <template #value><span class="text-body">{{ previewLabel }}</span></template>
          </i18n-t>
          <span v-if="settingsError" class="text-xs text-danger">{{ settingsError }}</span>
        </div>
      </div>
    </details>

    <!-- Toolbar -->
    <div v-if="!loading && registrations.length > 0" class="flex flex-wrap gap-3">
      <SearchBox v-model="searchQuery" :label="t('admin.registrations.searchAria')" :placeholder="t('admin.registrations.searchPlaceholder')" />
      <span class="text-sm text-quiet self-center whitespace-nowrap">
        {{ t('admin.registrations.count', filtered.length) }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-2 animate-pulse">
      <div v-for="n in 8" :key="n" class="bg-panel rounded-xl h-14" />
    </div>

    <!-- Empty -->
    <EmptyState
      v-else-if="registrations.length === 0"
      :title="t('admin.registrations.emptyTitle')"
      :description="t('admin.registrations.emptyDescription')"
    >
      <template #action>
        <RouterLink to="/launch" class="athar-btn-primary">
          {{ t('admin.registrations.openLaunch') }}
        </RouterLink>
      </template>
    </EmptyState>
    <EmptyState
      v-else-if="filtered.length === 0"
      :title="t('admin.registrations.noMatchTitle')"
      :description="t('admin.registrations.noMatchDescription')"
      :clear-label="t('admin.registrations.clearFilters')"
      @clear="searchQuery = ''"
    />

    <!-- Table -->
    <!-- A table, not AdminRow: a registration has nothing to open, and the email is its own link. -->
    <div v-else class="overflow-x-auto rounded-[14px] border border-divider bg-card">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
            <th class="px-5 py-3 text-start font-medium">{{ t('admin.common.name') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('admin.registrations.email') }}</th>
            <th class="px-4 py-3 text-start font-medium hidden sm:table-cell">{{ t('admin.registrations.whatsapp') }}</th>
            <th class="px-4 py-3 text-start font-medium hidden md:table-cell">{{ t('admin.registrations.country') }}</th>
            <th class="px-4 py-3 text-end font-medium hidden lg:table-cell">{{ t('admin.registrations.registered') }}</th>
            <th class="px-4 py-3 text-end font-medium w-px"></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in paged" :key="r.id" class="border-b border-divider last:border-0 hover:bg-page transition-colors">
            <td class="px-5 py-3 font-medium text-heading">{{ r.full_name }}</td>
            <td class="px-4 py-3 text-body"><a :href="`mailto:${r.email}`" class="hover:text-navy">{{ r.email }}</a></td>
            <td class="px-4 py-3 text-body hidden sm:table-cell">{{ r.phone || '—' }}</td>
            <td class="px-4 py-3 text-body hidden md:table-cell">{{ r.country || '—' }}</td>
            <td class="px-4 py-3 text-end text-quiet text-xs hidden lg:table-cell">{{ formatDate(r.created_at) }}</td>
            <td class="px-4 py-3 text-end">
              <button v-tooltip.top="t('admin.common.delete')" @click="deleteTarget = r" :aria-label="t('admin.common.delete')" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex items-center justify-center gap-3">
      <button type="button" class="athar-btn-secondary" :disabled="currentPage === 1" @click="goToPage(currentPage - 1)">{{ t('admin.registrations.prev') }}</button>
      <span class="text-sm text-quiet">{{ t('admin.registrations.page', { page: currentPage, total: totalPages }) }}</span>
      <button type="button" class="athar-btn-secondary" :disabled="currentPage === totalPages" @click="goToPage(currentPage + 1)">{{ t('admin.common.next') }}</button>
    </div>

    <ConfirmDelete v-if="deleteTarget" :title="t('admin.registrations.deleteTitle')" :busy="deleting" @close="deleteTarget = null" @confirm="doDelete">
      <i18n-t keypath="admin.registrations.deleteBody" tag="p" scope="global">
        <template #email><strong>{{ deleteTarget.email }}</strong></template>
      </i18n-t>
    </ConfirmDelete>

  </PageShell>
</template>

<script setup>
import ConfirmDelete from '@/components/admin/ConfirmDelete.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { useI18n } from 'vue-i18n'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { formatDateTime, formatEventLocal } from '@/utils/datetime'
import EmptyState from '@/components/common/EmptyState.vue'

const { t } = useI18n()

const registrations = ref([])
const loading = ref(true)
const error = ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

// ── Event settings (powers the /launch page) ─────────────────────────
const COMMON_OFFSETS = [
  { value: '+05:30', labelKey: 'admin.registrations.offsetIndia' },
  { value: '+05:00', labelKey: 'admin.registrations.offsetPakistan' },
  { value: '+04:00', labelKey: 'admin.registrations.offsetGulf' },
  { value: '+03:00', labelKey: 'admin.registrations.offsetMakkah' },
  { value: '+01:00', labelKey: 'admin.registrations.offsetEurope' },
  { value: '+00:00', labelKey: 'admin.registrations.offsetUk' },
  { value: '+07:00', labelKey: 'admin.registrations.offsetIndonesia' },
  { value: '+08:00', labelKey: 'admin.registrations.offsetMalaysia' },
  { value: '-05:00', labelKey: 'admin.registrations.offsetUsEast' },
  { value: '-08:00', labelKey: 'admin.registrations.offsetUsPacific' },
]
const settings = ref(null)
const settingsForm = reactive({ datetime: '', offset: '+05:30', headline: '', intro: '' })
const savingSettings = ref(false)
const settingsSaved = ref(false)
const settingsError = ref('')

const offsetOptions = computed(() => {
  const common = COMMON_OFFSETS.map(o => ({ value: o.value, label: t(o.labelKey) }))
  return settingsForm.offset && !COMMON_OFFSETS.some(o => o.value === settingsForm.offset)
    ? [{ value: settingsForm.offset, label: `GMT ${settingsForm.offset}` }, ...common]
    : common
})

function loadSettingsForm(s) {
  const m = String(s.event_at || '').match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})(?::\d{2})?(Z|[+-]\d{2}:\d{2})?$/)
  settingsForm.datetime = m ? m[1] : ''
  settingsForm.offset = m ? (m[2] === 'Z' ? '+00:00' : (m[2] || '+05:30')) : '+05:30'
  settingsForm.headline = s.headline || ''
  settingsForm.intro = s.intro || ''
}

function eventIso() {
  return settingsForm.datetime ? `${settingsForm.datetime}:00${settingsForm.offset}` : ''
}

const previewLabel = computed(() => {
  const iso = eventIso()
  return formatEventLocal(iso) || '—'
})

async function saveSettings() {
  settingsError.value = ''
  if (!settingsForm.datetime) { settingsError.value = t('admin.registrations.pickDate'); return }
  savingSettings.value = true
  try {
    settings.value = await adminApi.updateLaunchSettings({
      event_at: eventIso(),
      headline: settingsForm.headline,
      intro: settingsForm.intro,
    })
    settingsSaved.value = true
    setTimeout(() => { settingsSaved.value = false }, 2500)
  } catch {
    settingsError.value = t('admin.registrations.saveEventError')
  } finally {
    savingSettings.value = false
  }
}

const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = 20

const filtered = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return registrations.value
  return registrations.value.filter(r =>
    `${r.full_name} ${r.email} ${r.phone} ${r.country}`.toLowerCase().includes(q)
  )
})

const totalPages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize)))
const paged = computed(() => filtered.value.slice((currentPage.value - 1) * pageSize, currentPage.value * pageSize))

watch(searchQuery, () => { currentPage.value = 1 })
watch(totalPages, (tp) => { if (currentPage.value > tp) currentPage.value = tp })
function goToPage(p) { currentPage.value = Math.min(Math.max(1, p), totalPages.value) }

function formatDate(iso) {
  return formatDateTime(iso)
}

function exportCsv() {
  const headers = [t('admin.common.name'), t('admin.registrations.email'), t('admin.registrations.whatsapp'), t('admin.registrations.csvCountry'), t('admin.registrations.registered')]
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = filtered.value.map(r => [r.full_name, r.email, r.phone, r.country, r.created_at].map(esc).join(','))
  const csv = [headers.map(esc).join(','), ...rows].join('\r\n')
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `launch-registrations-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

async function doDelete() {
  deleting.value = true
  error.value = ''
  try {
    await adminApi.deleteRegistration(deleteTarget.value.id)
    registrations.value = registrations.value.filter(r => r.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch {
    error.value = t('admin.registrations.deleteError')
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(async () => {
  try {
    registrations.value = await adminApi.listRegistrations()
  } catch {
    error.value = t('admin.registrations.loadError')
  } finally {
    loading.value = false
  }
  try {
    const s = await adminApi.getLaunchSettings()
    settings.value = s
    loadSettingsForm(s)
  } catch { /* settings optional */ }
})
</script>
