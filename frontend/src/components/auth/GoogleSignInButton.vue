<template>
  <div class="gsi-button">
    <!-- Reserved slot so the button never collapses or flashes while the GIS
         script/config loads — this removes the layout shift (flicker). -->
    <div ref="host" class="flex justify-center min-h-[56px] sm:min-h-[48px]" />
    <p v-if="error" class="mt-2 text-center text-[15px] text-danger">{{ error }}</p>
  </div>

  <div class="my-5 flex items-center gap-3 text-sm text-faint">
    <span class="h-px flex-1 bg-divider" />
    <span>{{ t('auth.google.or') }}</span>
    <span class="h-px flex-1 bg-divider" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { loadGsiScript } from '@/utils/loadGsiScript'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n()

const host = ref(null)
const error = ref('')

function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve()
  return loadGsiScript()
}

async function onCredential(response) {
  error.value = ''
  try {
    await auth.loginWithGoogle(response.credential)
    router.push(auth.postAuthPath(route.query.redirect))
  } catch (e) {
    error.value = e.response?.data?.error || t('auth.google.error')
  }
}

onMounted(async () => {
  let clientId = ''
  try {
    const cfg = await authApi.googleConfig()
    clientId = cfg.client_id || ''
  } catch {
    return
  }
  if (!clientId) return

  try {
    await loadGsi()
  } catch {
    return
  }

  const width = Math.max(240, Math.min(400, host.value?.clientWidth || 320))
  window.google.accounts.id.initialize({
    client_id: clientId,
    callback: onCredential,
    auto_select: false,
  })
  window.google.accounts.id.renderButton(host.value, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    width,
    locale: locale.value || 'en',
  })
})
</script>
