<template>
  <!-- Pattern: Form (auth) -->
  <div class="flex min-h-screen items-center justify-center px-5 py-12">
    <div class="w-full max-w-md">
      <div class="text-center mb-6">
        <h1 class="text-[32px] font-medium leading-tight text-heading">{{ t('auth.register.title') }}</h1>
        <p class="mt-2 text-body">{{ t('auth.register.subtitle') }}</p>
      </div>

      <div class="athar-card sm:p-8">
        <template v-if="checkEmail">
          <p class="rounded-lg border border-divider bg-panel px-4 py-3 text-heading">
            {{ t('auth.register.checkEmail') }}
          </p>
          <button
            type="button"
            class="athar-btn-secondary mt-4 w-full"
            :disabled="resending || resent"
            @click="resend"
          >
            {{ resent ? t('auth.verifyBanner.sent') : t('auth.verifyBanner.resend') }}
          </button>
          <p class="mt-6 text-center text-body">
            <RouterLink :to="loginLink" class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
              {{ t('auth.register.signIn') }}
            </RouterLink>
          </p>
        </template>

        <template v-else>
          <GoogleSignInButton />
          <form @submit.prevent="handleRegister" class="space-y-5">
            <div v-if="errors.general" class="rounded-lg border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
              {{ errors.general }}
            </div>

            <div>
              <label for="register-fullname" class="mb-1.5 block font-medium text-heading">
                {{ t('auth.register.fullName') }}
                <span class="font-normal text-body">{{ t('auth.register.optional') }}</span>
              </label>
              <input
              id="register-fullname"
                v-model="form.fullName"
                type="text"
                autocomplete="name"
                class="athar-control"
                :placeholder="t('auth.register.namePlaceholder')"
              />
            </div>

            <div>
              <label for="register-username" class="mb-1.5 block font-medium text-heading">{{ t('auth.register.username') }}</label>
              <input
              id="register-username"
                v-model="form.username"
                type="text"
                required
                autocomplete="username"
                class="athar-control"
                :class="{ 'border-danger': errors.username }"
                :placeholder="t('auth.register.usernamePlaceholder')"
                @blur="validateUsername"
                @input="clearFieldError('username')"
              />
              <p v-if="errors.username" class="mt-1 text-[15px] text-danger">{{ errors.username }}</p>
            </div>

            <div>
              <label for="register-email" class="mb-1.5 block font-medium text-heading">{{ t('auth.register.email') }}</label>
              <input
              id="register-email"
                v-model="form.email"
                type="email"
                required
                autocomplete="email"
                class="athar-control"
                :class="{ 'border-danger': errors.email }"
                :placeholder="t('auth.register.emailPlaceholder')"
                @blur="validateEmail"
                @input="clearFieldError('email')"
              />
              <p v-if="errors.email" class="mt-1 text-[15px] text-danger">{{ errors.email }}</p>
            </div>

            <div>
              <label for="register-password" class="mb-1.5 block font-medium text-heading">{{ t('auth.register.password') }}</label>
              <input
              id="register-password"
                v-model="form.password"
                type="password"
                required
                minlength="8"
                autocomplete="new-password"
                class="athar-control"
                :class="{ 'border-danger': errors.password }"
                :placeholder="t('auth.register.passwordHint')"
                @blur="validatePassword"
                @input="clearFieldError('password')"
              />
              <p v-if="errors.password" class="mt-1 text-[15px] text-danger">{{ errors.password }}</p>
            </div>

            <button
              type="submit"
              :disabled="loading"
              class="athar-btn-main w-full"
            >
              {{ loading ? t('auth.register.creating') : t('auth.register.create') }}
            </button>
          </form>

          <p class="mt-6 text-center text-body">
            {{ t('auth.register.hasAccount') }}
            <RouterLink :to="loginLink" class="inline-flex min-h-11 items-center font-medium text-heading hover:underline">
              {{ t('auth.register.signIn') }}
            </RouterLink>
          </p>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { resolvePostAuthPath } from '@/auth/postAuthPath'
import GoogleSignInButton from '@/components/auth/GoogleSignInButton.vue'

const auth = useAuthStore()
const route = useRoute()
const { t } = useI18n()

// Same-origin check shared with login: only a safe path survives the round trip.
const redirectPath = computed(() => {
  const requested = route.query.redirect
  return resolvePostAuthPath(null, requested) === requested ? requested : ''
})
const loginLink = computed(() => ({
  name: 'login',
  query: redirectPath.value ? { redirect: redirectPath.value } : {},
}))

const form = ref({ fullName: '', username: '', email: '', password: '' })
const loading = ref(false)
const errors = ref({})
const checkEmail = ref(false)
const resending = ref(false)
const resent = ref(false)

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function setFieldError(field, message) {
  const next = { ...errors.value }
  if (message) next[field] = message
  else delete next[field]
  errors.value = next
}

function clearFieldError(field) {
  setFieldError(field, '')
}

function validateUsername() {
  setFieldError('username', form.value.username.trim() ? '' : t('auth.register.error'))
}

function validateEmail() {
  setFieldError('email', EMAIL_RE.test(form.value.email.trim()) ? '' : t('auth.register.invalidEmail'))
}

function validatePassword() {
  setFieldError('password', form.value.password.length >= 8 ? '' : t('auth.register.passwordHint'))
}

async function handleRegister() {
  errors.value = {}
  validateUsername()
  validateEmail()
  validatePassword()
  if (errors.value.email || errors.value.password || errors.value.username) return

  loading.value = true
  try {
    await auth.register(form.value.email, form.value.username, form.value.password, form.value.fullName)
    checkEmail.value = true
  } catch (e) {
    const data = e.response?.data || {}
    if (data.email) errors.value.email = Array.isArray(data.email) ? data.email[0] : data.email
    if (data.username) errors.value.username = Array.isArray(data.username) ? data.username[0] : data.username
    errors.value.general = data.non_field_errors?.[0] || (!data.email && !data.username ? t('auth.register.error') : '')
  } finally {
    loading.value = false
  }
}

async function resend() {
  resending.value = true
  try {
    await auth.resendVerification(form.value.email)
    resent.value = true
  } finally {
    resending.value = false
  }
}
</script>
