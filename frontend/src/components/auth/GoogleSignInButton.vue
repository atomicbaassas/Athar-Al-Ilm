<!-- Google's own button, drawn by Google and enlarged to match our pills. Goes after the form's
     main button. Takes no room when Google sign-in is off or blocked. -->
<template>
  <div v-if="!off">
    <div class="my-5 flex items-center gap-4 text-[15px] text-quiet">
      <span class="h-px flex-1 bg-divider" />
      <span>{{ t('auth.google.or') }}</span>
      <span class="h-px flex-1 bg-divider" />
    </div>
    <!-- The slot keeps its height while Google's script loads, so the card does not grow. -->
    <div ref="slot" class="relative h-[52px] overflow-hidden rounded-full" :class="ready ? '' : 'border border-divider bg-panel'">
      <div ref="host" class="gsi-host absolute left-0 top-0" />
    </div>
    <p v-if="error" role="alert" class="mt-2 text-center text-[15px] text-danger">{{ error }}</p>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { authApi } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'
import { useTheme } from '@/composables/useTheme'
import { loadGsiScript } from '@/utils/loadGsiScript'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { t, locale } = useI18n()

const { theme } = useTheme()

const slot = ref(null)
const host = ref(null)
const ready = ref(false)
const off = ref(false)
const error = ref('')

function loadGsi(language) {
  if (window.google?.accounts?.id) return Promise.resolve()
  return loadGsiScript(language)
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

// Google draws its button 40px high and at least 200px wide; ours are 52px high.
function draw() {
  if (!host.value) return
  const width = slot.value.clientWidth
  const scale = Math.min(1.3, width / 200)
  host.value.replaceChildren()
  host.value.style.transform = `scale(${scale})`
  host.value.style.top = `${(52 - 40 * scale) / 2}px`
  window.google.accounts.id.renderButton(host.value, {
    type: 'standard',
    theme: theme.value === 'dark' ? 'filled_black' : 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'pill',
    logo_alignment: 'center',
    width: Math.floor(width / scale),
    locale: locale.value,
  })
  ready.value = true
}

onMounted(async () => {
  try {
    const { client_id: clientId } = await authApi.googleConfig()
    if (!clientId) throw new Error('off')
    await loadGsi(locale.value)
    window.google.accounts.id.initialize({ client_id: clientId, callback: onCredential, auto_select: false })
  } catch {
    off.value = true
    return
  }
  draw()
  watch([theme, locale], draw, { flush: 'post' })
})
</script>

<style scoped>
/* Without a light scheme the browser paints a white box behind Google's frame in dark mode. */
.gsi-host { color-scheme: light; transform-origin: 0 0; }
</style>
