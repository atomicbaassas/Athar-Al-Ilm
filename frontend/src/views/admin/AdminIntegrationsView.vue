<template>
  <!-- Pattern: Settings / Configuration -->
  <PageShell class="space-y-8" width="reading">
    <AdminPageHeader title="Integrations" description="Superadmin-only API keys. Stored server-side and never shown again." />

    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>
    <div v-if="saved" class="bg-panel border border-divider text-heading px-5 py-4 rounded-xl text-sm mb-6">Saved.</div>

    <div v-if="loading" class="space-y-3 animate-pulse">
      <div class="bg-panel rounded-2xl h-40" />
      <div class="bg-panel rounded-2xl h-40" />
    </div>

    <form v-else class="space-y-4" @submit.prevent="save">
      <section
        v-for="field in fields"
        :key="field.key"
        class="bg-white border border-divider rounded-2xl shadow-sm"
      >
        <div class="px-5 py-4 border-b border-divider">
          <h2 class="font-semibold text-heading">{{ field.label }}</h2>
          <p class="text-xs text-quiet mt-0.5">{{ field.help }}</p>
        </div>
        <div class="px-5 py-5">
          <label class="block text-xs font-medium text-quiet mb-1">
            API key
            <span v-if="status[field.key]?.has_key" class="text-heading font-normal">
              · set
              <template v-if="status[field.key].key_hint"> ({{ status[field.key].key_hint }})</template>
              <template v-if="status[field.key].key_source && status[field.key].key_source !== 'admin'">
                · from {{ status[field.key].key_source }}
              </template>
            </span>
            <span v-else class="text-warn font-normal">· not set</span>
          </label>
          <PasswordField
            :aria-label="`${field.label || field.key} API key`" v-model="inputs[field.key]"
            autocomplete="off"
            :placeholder="status[field.key]?.has_key ? 'Enter a new key to replace it' : field.placeholder"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
          />
          <button
            v-if="status[field.key]?.has_key && status[field.key]?.key_source === 'admin'"
            type="button"
            class="mt-1.5 text-xs"
            :class="clearFlags[field.key] ? 'text-danger font-semibold' : 'text-quiet hover:text-danger'"
            @click="clearFlags[field.key] = !clearFlags[field.key]"
          >
            {{ clearFlags[field.key] ? 'Key will be removed on save · undo' : 'Remove stored key' }}
          </button>
        </div>
      </section>

      <section class="bg-white border border-divider rounded-2xl shadow-sm">
        <div class="px-5 py-4 border-b border-divider">
          <h2 class="font-semibold text-heading">YouTube channel</h2>
          <p class="text-xs text-quiet mt-0.5">Channel ID used with the YouTube Data API key above.</p>
        </div>
        <div class="px-5 py-5">
          <label class="block text-xs font-medium text-quiet mb-1">
            Channel ID
            <span v-if="channelSource === 'env'" class="text-heading font-normal">· from env</span>
          </label>
          <input
            aria-label="YouTube channel ID" v-model="youtubeChannelId"
            type="text"
            placeholder="UCxxxxxxxxxxxxxxxxxxxxxxxx"
            class="w-full border border-divider rounded-xl px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11"
          />
        </div>
      </section>

      <div class="flex justify-end">
        <button
          type="submit"
          :disabled="saving"
          class="inline-flex items-center px-5 py-2.5 rounded-xl bg-navy text-white text-sm font-semibold hover:bg-navy/90 disabled:opacity-60 min-h-11"
        >
          {{ saving ? 'Saving…' : 'Save keys' }}
        </button>
      </div>
    </form>
  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { onMounted, reactive, ref } from 'vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { adminApi } from '@/api/admin'

const fields = [
  {
    key: 'islamhouse_api_key',
    label: 'IslamHouse',
    help: 'Path key for api.islamhouse.com/v1/{KEY}. Required for library catalog via /athar/.',
    placeholder: 'Paste IslamHouse API key',
  },
  {
    key: 'dorar_api_key',
    label: 'Dorar',
    help: 'Athar Dorar token when issued. Gateway stays 501 until the adapter is wired.',
    placeholder: 'Paste Dorar API token',
  },
  {
    key: 'resend_api_key',
    label: 'Resend',
    help: 'Also updates Email Settings SMTP password for smtp.resend.com.',
    placeholder: 're_…',
  },
  {
    key: 'youtube_api_key',
    label: 'YouTube',
    help: 'YouTube Data API v3 key for the Videos admin feature.',
    placeholder: 'Paste YouTube API key',
  },
]

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const saved = ref(false)
const status = reactive({})
const inputs = reactive({})
const clearFlags = reactive({})
const youtubeChannelId = ref('')
const channelSource = ref('none')

for (const f of fields) {
  inputs[f.key] = ''
  clearFlags[f.key] = false
}

function apply(data) {
  for (const f of fields) {
    status[f.key] = data[f.key] || { has_key: false, key_hint: '', key_source: 'none' }
    inputs[f.key] = ''
    clearFlags[f.key] = false
  }
  youtubeChannelId.value = data.youtube_channel_id || ''
  channelSource.value = data.youtube_channel_id_source || 'none'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    apply(await adminApi.getIntegrationSettings())
  } catch (e) {
    error.value = e?.response?.data?.detail || e.message || 'Failed to load integrations.'
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  error.value = ''
  saved.value = false
  const payload = { youtube_channel_id: youtubeChannelId.value.trim() }
  for (const f of fields) {
    if (clearFlags[f.key]) payload[`clear_${f.key}`] = true
    else if (inputs[f.key].trim()) payload[f.key] = inputs[f.key].trim()
  }
  try {
    apply(await adminApi.updateIntegrationSettings(payload))
    saved.value = true
  } catch (e) {
    error.value = e?.response?.data?.detail || e.message || 'Save failed.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
