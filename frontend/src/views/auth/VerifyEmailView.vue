<template>
  <!-- Pattern: Form (auth) -->
  <div class="flex min-h-[calc(100vh-80px)] items-start justify-center px-5 py-12">
    <div class="w-full max-w-[460px] text-center">
      <div class="athar-card !rounded-[20px] !p-8">
        <AtharLoader v-if="state === 'pending'" :label="t('auth.verifyEmail.verifying')" />

        <template v-else-if="state === 'success'">
          <p class="rounded-control border border-divider bg-panel px-4 py-3 text-heading">
            {{ t('auth.verifyEmail.success') }}
          </p>
          <RouterLink :to="auth.isLoggedIn ? auth.homePath : '/login'" class="mt-4 inline-flex min-h-11 items-center font-medium text-heading hover:underline">
            {{ auth.isLoggedIn ? t('auth.verifyEmail.goToDashboard') : t('auth.verifyEmail.goToLogin') }}
          </RouterLink>
        </template>

        <template v-else-if="state === 'error'">
          <p class="rounded-control border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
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
import AtharLoader from '@/components/common/AtharLoader.vue'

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
