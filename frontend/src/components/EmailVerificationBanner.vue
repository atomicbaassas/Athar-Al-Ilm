<template>
  <div v-if="visible" class="flex items-center justify-center gap-x-2 border-b border-highlight bg-warn-bg px-4 py-1.5 text-[15px] text-warn">
    <div class="flex min-w-0 flex-wrap items-center justify-center gap-x-4">
      <span>{{ t('auth.verifyBanner.message') }}</span>
      <span v-if="sent" class="font-medium">{{ t('auth.verifyBanner.sent') }}</span>
      <button v-else @click="resend" :disabled="sending" class="inline-flex min-h-11 items-center font-medium underline hover:no-underline disabled:opacity-60">
        {{ t('auth.verifyBanner.resend') }}
      </button>
    </div>
    <button @click="dismiss" class="-me-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-warn" :aria-label="t('announce.close')">
      <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { t } = useI18n()

const DISMISS_KEY = 'verify_banner_dismissed'
const dismissed = ref(typeof window !== 'undefined' && sessionStorage.getItem(DISMISS_KEY) === '1')
const sending = ref(false)
const sent = ref(false)

const visible = computed(() =>
  auth.isLoggedIn && auth.user && !auth.user.is_verified && !dismissed.value
)

function dismiss() {
  dismissed.value = true
  sessionStorage.setItem(DISMISS_KEY, '1')
}

async function resend() {
  sending.value = true
  try {
    await auth.resendVerification()
    sent.value = true
  } finally {
    sending.value = false
  }
}
</script>
