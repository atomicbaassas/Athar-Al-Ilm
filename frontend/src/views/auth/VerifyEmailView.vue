<template>
  <!-- Pattern: Form (auth) -->
  <div class="min-h-screen bg-panel flex items-center justify-center px-4 py-12">
    <div class="w-full max-w-md text-center">
      <div class="bg-card rounded-2xl shadow-sm border border-divider p-8">
        <p v-if="state === 'pending'" class="text-body">{{ t('auth.verifyEmail.verifying') }}</p>

        <template v-else-if="state === 'success'">
          <p class="text-heading text-sm bg-panel border border-divider rounded-lg px-4 py-3">
            {{ t('auth.verifyEmail.success') }}
          </p>
          <RouterLink :to="auth.isLoggedIn ? auth.homePath : '/login'" class="inline-block mt-4 text-heading hover:underline font-medium text-sm">
            {{ auth.isLoggedIn ? t('auth.verifyEmail.goToDashboard') : t('auth.verifyEmail.goToLogin') }}
          </RouterLink>
        </template>

        <template v-else-if="state === 'error'">
          <p class="text-danger text-sm bg-danger-bg border border-danger/40 rounded-lg px-4 py-3">
            {{ t('auth.verifyEmail.error') }}
          </p>
        </template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const auth = useAuthStore()
const { t } = useI18n()

const state = ref('pending')

onMounted(async () => {
  const token = (route.query.token || '').toString()
  if (!token) {
    state.value = 'error'
    return
  }
  try {
    await auth.completeEmailVerification(token)
    state.value = 'success'
  } catch {
    state.value = 'error'
  }
})
</script>
