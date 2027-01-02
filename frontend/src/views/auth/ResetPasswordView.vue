<template>
  <!-- Pattern: Form (auth) -->
  <AuthCard :title="t('auth.resetPassword.title')">
    <div v-if="!token" class="text-center">
      <p class="rounded-control border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
        {{ t('auth.resetPassword.invalidToken') }}
      </p>
      <RouterLink to="/forgot-password" class="mt-4 inline-flex min-h-11 items-center font-medium text-heading hover:underline">
        {{ t('auth.forgotPassword.title') }}
      </RouterLink>
    </div>

    <div v-else-if="success" class="text-center">
      <p class="rounded-control border border-divider bg-panel px-4 py-3 text-heading">
        {{ t('auth.resetPassword.success') }}
      </p>
      <RouterLink to="/login" class="mt-4 inline-flex min-h-11 items-center font-medium text-heading hover:underline">
        {{ t('auth.resetPassword.goToLogin') }}
      </RouterLink>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="space-y-5">
      <div v-if="error" role="alert" class="rounded-control border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
        {{ error }}
      </div>

      <div>
        <label for="resetpassword-password" class="mb-1.5 block font-medium text-heading">{{ t('auth.resetPassword.password') }}</label>
        <PasswordField
          id="resetpassword-password"
          v-model="password"
          required
          minlength="8"
          autocomplete="new-password"
          class="athar-control"
          :placeholder="t('auth.resetPassword.passwordPlaceholder')"
        />
      </div>

      <div>
        <label for="resetpassword-confirm" class="mb-1.5 block font-medium text-heading">{{ t('auth.resetPassword.confirm') }}</label>
        <PasswordField
          id="resetpassword-confirm"
          v-model="confirm"
          required
          autocomplete="new-password"
          class="athar-control"
          :placeholder="t('auth.resetPassword.confirmPlaceholder')"
        />
        <p v-if="mismatch" role="alert" class="mt-1.5 text-sm text-danger">{{ t('auth.resetPassword.mismatch') }}</p>
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="athar-btn-main w-full"
      >
        {{ loading ? t('auth.resetPassword.saving') : t('auth.resetPassword.save') }}
      </button>
    </form>
  </AuthCard>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AuthCard from '@/components/auth/AuthCard.vue'
import PasswordField from '@/components/common/PasswordField.vue'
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
