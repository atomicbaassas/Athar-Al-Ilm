<template>
  <!-- Pattern: Settings / Configuration -->
  <PageShell class="space-y-8" width="reading">
    <AdminPageHeader title="Email Settings" description="SMTP credentials used to send campaigns. The password is never shown again." />

    <div v-if="error" class="bg-danger-bg border border-danger/40 text-danger px-5 py-4 rounded-xl text-sm mb-6">{{ error }}</div>

    <div v-if="loading" class="animate-pulse space-y-3">
      <div v-for="n in 6" :key="n" class="bg-panel rounded-xl h-12" />
    </div>

    <template v-else>
      <!-- Status -->
      <div class="mb-6 flex items-center gap-2 text-sm">
        <span v-if="form.configured" class="inline-flex items-center gap-1.5 text-heading bg-panel border border-divider rounded-full px-3 py-1 font-medium">
          <span class="w-1.5 h-1.5 rounded-full bg-navy" /> SMTP configured
        </span>
        <span v-else class="inline-flex items-center gap-1.5 text-warn bg-warn-bg border border-warn/40 rounded-full px-3 py-1 font-medium">
          <span class="w-1.5 h-1.5 rounded-full bg-highlight" /> Not configured — sends use the dev console backend
        </span>
      </div>

      <div class="athar-card space-y-3">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="sm:col-span-2">
            <label for="emailsettings-host" class="block text-sm font-medium text-body mb-1.5">SMTP host</label>
            <input id="emailsettings-host" v-model="form.host" type="text" placeholder="smtp.your-provider.com"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <div>
            <label for="emailsettings-port" class="block text-sm font-medium text-body mb-1.5">Port</label>
            <input id="emailsettings-port" v-model.number="form.port" type="number"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
        </div>

        <div>
          <label for="emailsettings-username" class="block text-sm font-medium text-body mb-1.5">Username</label>
          <input id="emailsettings-username" v-model="form.username" type="text" autocomplete="off" placeholder="SMTP username / API key id"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
        </div>

        <div>
          <label class="block text-sm font-medium text-body mb-1.5">Password</label>
          <PasswordField aria-label="Password" v-model="passwordInput" autocomplete="new-password"
            :placeholder="form.has_password ? `Saved (${form.password_hint}) — leave blank to keep` : 'SMTP password / API key'"
            class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          <button v-if="form.has_password" type="button" @click="clearPassword = !clearPassword"
            class="mt-1.5 text-xs" :class="clearPassword ? 'text-danger font-medium' : 'text-quiet hover:text-body'">
            {{ clearPassword ? 'Will remove the saved password on save' : 'Remove saved password' }}
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="emailsettings-from-email" class="block text-sm font-medium text-body mb-1.5">From address</label>
            <input id="emailsettings-from-email" v-model="form.from_email" type="text" placeholder="Athar Al 'Ilm <no-reply@atharulilm.or.tz>"
              class="w-full border border-divider rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-navy/40 min-h-11" />
          </div>
          <div class="flex items-end gap-4 pb-1">
            <label class="inline-flex items-center gap-2 text-sm text-body">
              <input v-model="form.use_tls" type="checkbox" class="rounded border-field text-navy focus:ring-navy/40" /> TLS
            </label>
            <label class="inline-flex items-center gap-2 text-sm text-body">
              <input v-model="form.use_ssl" type="checkbox" class="rounded border-field text-navy focus:ring-navy/40" /> SSL
            </label>
          </div>
        </div>

        <p class="text-xs text-quiet">Use TLS for port 587 (STARTTLS) or SSL for port 465. Leave the host blank to disable real sending in development.</p>

        <div class="flex items-center justify-end gap-3 pt-2 border-t border-divider">
          <span v-if="saved" class="text-sm text-heading font-medium">Saved ✓</span>
          <button :disabled="saving" @click="save"
            class="bg-navy hover:bg-navy/90 disabled:opacity-60 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-11">
            {{ saving ? 'Saving…' : 'Save settings' }}
          </button>
        </div>
      </div>
    </template>
  </PageShell>
</template>

<script setup>
import AdminPageHeader from '@/components/admin/AdminPageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import { ref, reactive, onMounted } from 'vue'
import PasswordField from '@/components/common/PasswordField.vue'
import { adminApi } from '@/api/admin'

const form = reactive({ host: '', port: 587, username: '', use_tls: true, use_ssl: false, from_email: '', has_password: false, password_hint: '', configured: false })
const passwordInput = ref('')
const clearPassword = ref(false)
const loading = ref(true)
const saving = ref(false)
const saved = ref(false)
const error = ref('')

function apply(data) {
  Object.assign(form, {
    host: data.host || '', port: data.port || 587, username: data.username || '',
    use_tls: !!data.use_tls, use_ssl: !!data.use_ssl, from_email: data.from_email || '',
    has_password: !!data.has_password, password_hint: data.password_hint || '', configured: !!data.configured,
  })
}

async function load() {
  loading.value = true
  try {
    apply(await adminApi.getEmailSettings())
  } catch {
    error.value = 'Could not load email settings. This account needs Email Marketing access.'
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true; error.value = ''
  try {
    const payload = {
      host: form.host.trim(),
      port: form.port,
      username: form.username.trim(),
      use_tls: form.use_tls,
      use_ssl: form.use_ssl,
      from_email: form.from_email.trim(),
    }
    if (clearPassword.value) payload.clear_password = true
    else if (passwordInput.value) payload.password = passwordInput.value
    apply(await adminApi.updateEmailSettings(payload))
    passwordInput.value = ''
    clearPassword.value = false
    saved.value = true
    setTimeout(() => { saved.value = false }, 2500)
  } catch (e) {
    error.value = e?.response?.data?.port || 'Could not save settings.'
  } finally {
    saving.value = false
  }
}

onMounted(load)
</script>
