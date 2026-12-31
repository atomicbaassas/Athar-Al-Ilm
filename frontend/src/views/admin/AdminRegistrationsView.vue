<template>
  <!-- Pattern: List / Index -->
  <PageShell class="space-y-8" width="list">

    <AdminPageHeader title="Registrations" description="People signed up for the live launch.">
      <template #actions>
        <button
          v-if="registrations.length"
          type="button"
          @click="exportCsv"
          class="athar-btn-secondary"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
          Export CSV
        </button>
      </template>
    </AdminPageHeader>

    <div v-if="actionError" class="bg-danger-bg border border-danger/40 text-danger px-5 py-3 rounded-xl text-sm mb-6 flex items-start justify-between gap-3">
      <span>{{ actionError }}</span>
      <button @click="actionError = ''" class="text-danger shrink-0">✕</button>
    </div>
    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

    <!-- Event settings (powers the public /launch page) -->
    <details class="bg-white border border-divider rounded-2xl shadow-sm mb-8" open>
      <summary class="flex items-center justify-between gap-3 px-5 py-4 cursor-pointer select-none">
        <div>
          <h2 class="font-semibold text-heading">Event settings</h2>
          <p class="text-xs text-quiet mt-0.5">Date, headline and intro shown on the <span class="font-mono">/launch</span> page.</p>
        </div>
        <span v-if="settingsSaved" class="text-xs text-heading font-semibold shrink-0">Saved ✓</span>
      </summary>
      <div class="px-5 pb-5 grid sm:grid-cols-2 gap-4 border-t border-divider pt-5">
        <div>
          <label class="block text-xs font-medium text-quiet mb-1">Date &amp; time</label>
          <input aria-label="Date and time" v-model="settingsForm.datetime" type="datetime-local"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        </div>
        <div>
          <label class="block text-xs font-medium text-quiet mb-1">Timezone</label>
          <select aria-label="Time zone" v-model="settingsForm.offset"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm bg-white cursor-pointer focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11">
            <option v-for="o in offsetOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-quiet mb-1">Headline</label>
          <input aria-label="Headline" v-model="settingsForm.headline" type="text" maxlength="120"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        </div>
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-quiet mb-1">Intro paragraph</label>
          <textarea aria-label="Intro paragraph" v-model="settingsForm.intro" rows="3"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 resize-none min-h-11"></textarea>
        </div>
        <div class="sm:col-span-2 flex flex-wrap items-center gap-3">
          <button @click="saveSettings" :disabled="savingSettings"
            class="bg-navy hover:bg-navy/90 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2.5 rounded-xl transition-colors min-h-11">
            {{ savingSettings ? 'Saving…' : 'Save event settings' }}
          </button>
          <span class="text-xs text-quiet">Preview: <span class="text-body">{{ previewLabel }}</span></span>
          <span v-if="settingsError" class="text-xs text-danger">{{ settingsError }}</span>
        </div>
      </div>
    </details>

    <!-- Toolbar -->
    <div v-if="!loading && registrations.length > 0" class="mb-6 flex flex-col sm:flex-row gap-3">
      <div class="relative flex-1">
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-quiet pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <circle cx="11" cy="11" r="8"/><path stroke-linecap="round" stroke-width="2" d="m21 21-4.35-4.35"/>
        </svg>
        <input aria-label="Search registrations" v-model="searchQuery" type="search" placeholder="Search name, email, phone, country…"
          class="w-full border border-divider rounded-xl pl-9 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
      </div>
      <span class="text-sm text-quiet self-center whitespace-nowrap">
        {{ filtered.length }} registration{{ filtered.length === 1 ? '' : 's' }}
      </span>
    </div>

    <!-- Loading -->
    <div v-if="loading" class="space-y-2 animate-pulse">
      <div v-for="n in 8" :key="n" class="bg-panel rounded-xl h-14" />
    </div>

    <!-- Empty -->
    <EmptyState
      v-else-if="registrations.length === 0"
      title="No registrations yet"
      description="Signups from /launch will appear here."
    >
      <template #action>
        <RouterLink to="/launch" class="inline-flex items-center justify-center min-h-11 px-4 rounded-xl bg-navy text-white text-sm font-semibold">
          Open launch page
        </RouterLink>
      </template>
    </EmptyState>
    <EmptyState
      v-else-if="filtered.length === 0"
      title="No registrations match this search"
      description="Try a broader term or reset the search."
      clear-label="Clear all filters"
      @clear="searchQuery = ''"
    />

    <!-- Table -->
    <div v-else class="bg-white border border-divider rounded-2xl overflow-x-auto shadow-sm">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-divider text-xs text-quiet uppercase tracking-wider">
            <th class="px-5 py-3 text-start font-medium">Name</th>
            <th class="px-4 py-3 text-start font-medium">Email</th>
            <th class="px-4 py-3 text-start font-medium hidden sm:table-cell">WhatsApp</th>
            <th class="px-4 py-3 text-start font-medium hidden md:table-cell">Country / City</th>
            <th class="px-4 py-3 text-end font-medium hidden lg:table-cell">Registered</th>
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
              <button v-tooltip.top="'Delete'" @click="deleteTarget = r" aria-label="Delete" class="min-h-11 min-w-11 w-11 h-11 -mx-1 rounded-lg inline-flex items-center justify-center text-quiet hover:text-danger hover:bg-danger-bg transition-colors">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="!loading && totalPages > 1" class="flex items-center justify-center gap-1.5 mt-6">
      <button @click="goToPage(currentPage - 1)" :disabled="currentPage === 1"
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11">Prev</button>
      <span class="text-sm text-quiet px-2">Page {{ currentPage }} / {{ totalPages }}</span>
      <button @click="goToPage(currentPage + 1)" :disabled="currentPage === totalPages"
        class="px-3 py-2 text-sm rounded-lg border border-divider text-body hover:border-navy/40 hover:text-navy disabled:opacity-40 disabled:cursor-not-allowed transition-colors min-h-11">Next</button>
    </div>

    <!-- Delete modal -->
    <div v-if="deleteTarget" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm" @click.self="deleteTarget = null">
      <div class="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6">
        <h3 class="font-semibold text-heading mb-1">Delete registration?</h3>
        <p class="text-sm text-quiet mb-5"><strong>{{ deleteTarget.email }}</strong> will be removed from the list.</p>
        <div class="flex gap-3">
          <button @click="deleteTarget = null" class="flex-1 px-4 py-2.5 text-sm text-body border border-divider rounded-xl hover:text-heading transition-colors min-h-11">Cancel</button>
          <button :disabled="deleting" @click="doDelete" class="flex-1 px-4 py-2.5 bg-danger hover:bg-danger/90 disabled:opacity-60 text-white text-sm font-semibold rounded-xl transition-colors min-h-11">
            {{ deleting ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { adminApi } from '@/api/admin'
import { formatDateTime, formatEventLocal } from '@/utils/datetime'
import EmptyState from '@/components/common/EmptyState.vue'

const registrations = ref([])
const loading = ref(true)
const error = ref('')
const actionError = ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

// ── Event settings (powers the /launch page) ─────────────────────────
const COMMON_OFFSETS = [
  { value: '+05:30', label: 'GMT+5:30 — India / Sri Lanka' },
  { value: '+05:00', label: 'GMT+5:00 — Pakistan' },
  { value: '+04:00', label: 'GMT+4:00 — UAE / Gulf' },
  { value: '+03:00', label: 'GMT+3:00 — Makkah / Türkiye' },
  { value: '+01:00', label: 'GMT+1:00 — Central Europe' },
  { value: '+00:00', label: 'GMT — UK / UTC' },
  { value: '+07:00', label: 'GMT+7:00 — Indonesia (WIB)' },
  { value: '+08:00', label: 'GMT+8:00 — Malaysia / Singapore' },
  { value: '-05:00', label: 'GMT-5:00 — US Eastern' },
  { value: '-08:00', label: 'GMT-8:00 — US Pacific' },
]
const settings = ref(null)
const settingsForm = reactive({ datetime: '', offset: '+05:30', headline: '', intro: '' })
const savingSettings = ref(false)
const settingsSaved = ref(false)
const settingsError = ref('')

const offsetOptions = computed(() =>
  settingsForm.offset && !COMMON_OFFSETS.some(o => o.value === settingsForm.offset)
    ? [{ value: settingsForm.offset, label: `GMT ${settingsForm.offset}` }, ...COMMON_OFFSETS]
    : COMMON_OFFSETS
)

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
  if (!settingsForm.datetime) { settingsError.value = 'Pick a date and time.'; return }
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
    settingsError.value = 'Could not save event settings.'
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
  const headers = ['Name', 'Email', 'WhatsApp', 'Country/City', 'Registered']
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
  try {
    await adminApi.deleteRegistration(deleteTarget.value.id)
    registrations.value = registrations.value.filter(r => r.id !== deleteTarget.value.id)
    deleteTarget.value = null
  } catch {
    actionError.value = 'Could not delete this registration.'
    deleteTarget.value = null
  } finally {
    deleting.value = false
  }
}

onMounted(async () => {
  try {
    registrations.value = await adminApi.listRegistrations()
  } catch {
    error.value = 'Could not load registrations. This account needs Registrations access.'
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
