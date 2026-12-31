<template>
  <!-- Pattern: Form (auth) -->
  <div class="min-h-screen bg-gray-50 flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md">
      <div class="text-center mb-6">
        <h1 class="text-2xl font-semibold text-gray-900">{{ t('auth.register.title') }}</h1>
        <p class="text-gray-500 mt-1">{{ t('auth.register.subtitle') }}</p>
      </div>

      <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-8">
        <template v-if="checkEmail">
          <p class="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-3">
            {{ t('auth.register.checkEmail') }}
          </p>
          <button
            type="button"
            class="mt-4 w-full border border-emerald-200 text-emerald-800 py-2 rounded-lg text-sm font-medium hover:bg-emerald-50 disabled:opacity-60"
            :disabled="resending || resent"
            @click="resend"
          >
            {{ resent ? t('auth.verifyBanner.sent') : t('auth.verifyBanner.resend') }}
          </button>
          <p class="text-center text-sm text-gray-500 mt-6">
            <RouterLink :to="loginLink" class="text-emerald-700 hover:underline font-medium">
              {{ t('auth.register.signIn') }}
            </RouterLink>
          </p>
        </template>

        <template v-else>
          <GoogleSignInButton />
          <form @submit.prevent="handleRegister" class="space-y-5">
            <div v-if="errors.general" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
              {{ errors.general }}
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">
                {{ t('auth.register.fullName') }}
                <span class="text-gray-500">{{ t('auth.register.optional') }}</span>
              </label>
              <input
                v-model="form.fullName"
                type="text"
                autocomplete="name"
                class="w-full px-4 py-2.5 text-base border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                :placeholder="t('auth.register.namePlaceholder')"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">{{ t('auth.register.username') }}</label>
              <input
                v-model="form.username"
                type="text"
                required
                autocomplete="username"
                class="w-full px-4 py-2.5 text-base border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                :class="{ 'border-red-400': errors.username }"
                :placeholder="t('auth.register.usernamePlaceholder')"
                @blur="validateUsername"
                @input="clearFieldError('username')"
              />
              <p v-if="errors.username" class="text-red-600 text-xs mt-1">{{ errors.username }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">{{ t('auth.register.email') }}</label>
              <input
                v-model="form.email"
                type="email"
                required
                autocomplete="email"
                class="w-full px-4 py-2.5 text-base border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                :class="{ 'border-red-400': errors.email }"
                :placeholder="t('auth.register.emailPlaceholder')"
                @blur="validateEmail"
                @input="clearFieldError('email')"
              />
              <p v-if="errors.email" class="text-red-600 text-xs mt-1">{{ errors.email }}</p>
            </div>

            <div>
              <label class="block text-sm font-medium text-gray-700 mb-1">{{ t('auth.register.password') }}</label>
              <input
                v-model="form.password"
                type="password"
                required
                minlength="8"
                autocomplete="new-password"
                class="w-full px-4 py-2.5 text-base border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                :class="{ 'border-red-400': errors.password }"
                :placeholder="t('auth.register.passwordHint')"
                @blur="validatePassword"
                @input="clearFieldError('password')"
              />
              <p v-if="errors.password" class="text-red-600 text-xs mt-1">{{ errors.password }}</p>
            </div>

            <button
              type="submit"
              :disabled="loading"
              class="w-full bg-brand hover:bg-brand-dark disabled:opacity-60 text-white py-2 px-4 text-sm rounded-lg font-semibold transition-colors"
            >
              {{ loading ? t('auth.register.creating') : t('auth.register.create') }}
            </button>
          </form>

          <p class="text-center text-sm text-gray-500 mt-6">
            {{ t('auth.register.hasAccount') }}
            <RouterLink :to="loginLink" class="text-emerald-700 hover:underline font-medium">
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
