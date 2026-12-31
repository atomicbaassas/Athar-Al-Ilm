<template>
  <!-- Pattern: Form (auth) -->
  <div class="flex min-h-screen items-center justify-center px-5 py-12">
    <div class="w-full max-w-md">
      <div class="text-center mb-6">
        <h1 class="text-[32px] font-medium leading-tight text-heading">{{ t('auth.resetPassword.title') }}</h1>
      </div>

      <div class="athar-card sm:p-8">
        <div v-if="!token" class="text-center">
          <p class="rounded-lg border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
            {{ t('auth.resetPassword.invalidToken') }}
          </p>
          <RouterLink to="/forgot-password" class="mt-4 inline-flex min-h-11 items-center font-medium text-heading hover:underline">
            {{ t('auth.forgotPassword.title') }}
          </RouterLink>
        </div>

        <div v-else-if="success" class="text-center">
          <p class="rounded-lg border border-divider bg-panel px-4 py-3 text-heading">
            {{ t('auth.resetPassword.success') }}
          </p>
          <RouterLink to="/login" class="mt-4 inline-flex min-h-11 items-center font-medium text-heading hover:underline">
            {{ t('auth.resetPassword.goToLogin') }}
          </RouterLink>
        </div>

        <form v-else @submit.prevent="handleSubmit" class="space-y-5">
          <div v-if="error" class="rounded-lg border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
            {{ error }}
          </div>

          <div>
            <label for="resetpassword-password" class="mb-1.5 block font-medium text-heading">{{ t('auth.resetPassword.password') }}</label>
            <input
              id="resetpassword-password"
              v-model="password"
              type="password"
              required
              minlength="8"
              autocomplete="new-password"
              class="athar-control"
              :placeholder="t('auth.resetPassword.passwordHint')"
            />
          </div>

          <div>
            <label for="resetpassword-confirm" class="mb-1.5 block font-medium text-heading">{{ t('auth.resetPassword.confirm') }}</label>
            <input
              id="resetpassword-confirm"
              v-model="confirm"
              type="password"
              required
              autocomplete="new-password"
              class="athar-control"
            />
            <p v-if="mismatch" class="mt-1 text-[15px] text-danger">{{ t('auth.resetPassword.mismatch') }}</p>
          </div>

          <button
            type="submit"
            :disabled="loading"
            class="athar-btn-main w-full"
          >
            {{ loading ? t('auth.resetPassword.saving') : t('auth.resetPassword.save') }}
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { authApi } from '@/api/auth'

const route = useRoute()
const { t } = useI18n()

const token = computed(() => (route.query.token || '').toString())
const password = ref('')
const confirm = ref('')
const loading = ref(false)
const success = ref(false)
const error = ref('')

const mismatch = computed(() => confirm.value.length > 0 && password.value !== confirm.value)

async function handleSubmit() {
  error.value = ''
  if (password.value.length < 8) {
    error.value = t('auth.resetPassword.passwordHint')
    return
  }
  if (password.value !== confirm.value) return

  loading.value = true
  try {
    await authApi.resetPassword(token.value, password.value)
    success.value = true
  } catch (e) {
    error.value = e.response?.data?.error || t('auth.resetPassword.invalidToken')
  } finally {
    loading.value = false
  }
}
</script>
