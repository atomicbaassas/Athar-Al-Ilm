<template>
  <!-- Pattern: Form (auth) -->
  <div class="flex min-h-screen items-center justify-center px-5 py-12">
    <div class="w-full max-w-md">
      <div class="text-center mb-6">
        <h1 class="text-[32px] font-medium leading-tight text-heading">{{ t('auth.forgotPassword.title') }}</h1>
        <p class="mt-2 text-body">{{ t('auth.forgotPassword.subtitle') }}</p>
      </div>

      <div class="athar-card sm:p-8">
        <div v-if="sent" class="text-center">
          <p class="rounded-lg border border-divider bg-panel px-4 py-3 text-heading">
            {{ t('auth.forgotPassword.success') }}
          </p>
        </div>

        <form v-else @submit.prevent="handleSubmit" class="space-y-5">
          <div v-if="error" class="rounded-lg border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
            {{ error }}
          </div>

          <div>
            <label for="forgotpassword-email" class="mb-1.5 block font-medium text-heading">{{ t('auth.forgotPassword.email') }}</label>
            <input
              id="forgotpassword-email"
              v-model="email"
              type="email"
              required
              autocomplete="email"
              class="athar-control"
              :placeholder="t('auth.forgotPassword.emailPlaceholder')"
            />
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="athar-btn-main w-full"
          >
            {{ loading ? t('auth.forgotPassword.sending') : t('auth.forgotPassword.send') }}
          </button>
        </form>

        <p class="mt-6 text-center text-body">
          <RouterLink to="/login" class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
            {{ t('auth.forgotPassword.backToLogin') }}
          </RouterLink>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { authApi } from '@/api/auth'

const { t } = useI18n()

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const email = ref('')
const loading = ref(false)
const sent = ref(false)
const error = ref('')

async function handleSubmit() {
  error.value = ''
  if (!EMAIL_RE.test(email.value.trim())) {
    error.value = t('auth.register.invalidEmail')
    return
  }
  loading.value = true
  try {
    await authApi.forgotPassword(email.value.trim())
    sent.value = true
  } catch {
    // Backend always returns success for this endpoint (no enumeration), so
    // this only fires on network/server errors.
    error.value = t('auth.login.error')
  } finally {
    loading.value = false
  }
}
</script>
