<template>
  <!-- Pattern: Form (auth) -->
  <AuthCard :title="t('auth.login.title')" :subtitle="t('auth.login.subtitle')">
    <form @submit.prevent="handleLogin" class="space-y-5">
      <div v-if="error" role="alert" class="rounded-lg border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
        {{ error }}
      </div>

      <div>
        <label for="login-email" class="mb-1.5 block font-medium text-heading">{{ t('auth.login.email') }}</label>
        <input
          id="login-email"
          v-model="form.email"
          type="email"
          required
          autocomplete="email"
          class="athar-control"
          :class="{ 'border-danger': fieldErrors.email }"
          :placeholder="t('auth.login.emailPlaceholder')"
          @blur="validateEmail"
          @input="clearFieldError('email')"
        />
        <p v-if="fieldErrors.email" role="alert" class="mt-1.5 text-[15px] text-danger">{{ fieldErrors.email }}</p>
      </div>

      <div>
        <div class="flex flex-wrap items-center justify-between gap-x-3">
          <label for="login-password" class="block font-medium text-heading">{{ t('auth.login.password') }}</label>
          <RouterLink to="/forgot-password" class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
            {{ t('auth.forgotLink') }}
          </RouterLink>
        </div>
        <PasswordField
          id="login-password"
          v-model="form.password"
          required
          autocomplete="current-password"
          class="athar-control"
          :class="{ 'border-danger': fieldErrors.password }"
          :placeholder="t('auth.login.passwordPlaceholder')"
          @blur="validatePassword"
          @input="clearFieldError('password')"
        />
        <p v-if="fieldErrors.password" role="alert" class="mt-1.5 text-[15px] text-danger">{{ fieldErrors.password }}</p>
      </div>

      <button
        type="submit"
        :disabled="loading"
        class="athar-btn-main w-full"
      >
        {{ loading ? t('auth.login.signingIn') : t('auth.login.signIn') }}
      </button>
    </form>

    <GoogleSignInButton />

    <template #footer>
      {{ t('auth.login.noAccount') }}
      <RouterLink to="/register" class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
        {{ t('auth.login.createFree') }}
      </RouterLink>
    </template>
  </AuthCard>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import AuthCard from '@/components/auth/AuthCard.vue'
import PasswordField from '@/components/common/PasswordField.vue'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton.vue'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { t } = useI18n()

const form = ref({ email: '', password: '' })
const loading = ref(false)
const error = ref('')
const fieldErrors = ref({ email: '', password: '' })

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function clearFieldError(field) {
  if (fieldErrors.value[field]) fieldErrors.value[field] = ''
  if (error.value) error.value = ''
}

function validateEmail() {
  fieldErrors.value.email = EMAIL_RE.test(form.value.email.trim())
    ? ''
    : t('auth.register.invalidEmail')
}

function validatePassword() {
  fieldErrors.value.password = form.value.password
    ? ''
    : t('auth.login.passwordRequired')
}

async function handleLogin() {
  error.value = ''
  validateEmail()
  validatePassword()
  if (fieldErrors.value.email || fieldErrors.value.password) return
  loading.value = true
  try {
    await auth.login(form.value.email, form.value.password)
    router.push(auth.postAuthPath(route.query.redirect))

  } catch (e) {
    error.value = e.response?.data?.error || t('auth.login.error')
  } finally {
    loading.value = false
  }
}
</script>
