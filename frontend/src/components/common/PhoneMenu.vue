<!-- What the site header holds, for the phone screens that hide it. Sits on a navy band. -->
<template>
  <button
    type="button"
    class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-quiet text-white"
    :aria-label="t('nav.accountMenu')"
    :title="t('nav.accountMenu')"
    aria-haspopup="dialog"
    :aria-expanded="open"
    @click="open = true"
  >
    <i class="pi pi-user" aria-hidden="true" />
  </button>

  <!-- On the body: the band clips and stacks whatever is inside it. -->
  <Teleport v-if="open" to="body">
    <AppDialog :title="t('nav.accountMenu')" :close-label="t('nav.closeMenu')" @close="open = false">
      <div class="flex flex-col gap-3">
        <div class="flex items-center gap-3">
          <LanguageSelect class="min-w-0 flex-1" />
          <ThemeToggle />
        </div>
        <RouterLink v-if="auth.isLoggedIn" to="/dashboard" class="athar-btn-primary" @click="open = false">{{ t('nav.myDashboard') }}</RouterLink>
        <RouterLink v-else to="/login" class="athar-btn-primary" @click="open = false">{{ t('nav.login') }}</RouterLink>
        <RouterLink v-if="auth.can('videos')" to="/videos" class="athar-btn-secondary" @click="open = false">{{ t('nav.videos') }}</RouterLink>
        <RouterLink v-if="auth.hasAdminAccess" to="/admin" class="athar-btn-secondary" @click="open = false">{{ t('nav.admin') }}</RouterLink>
      </div>
    </AppDialog>
  </Teleport>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import AppDialog from '@/components/common/AppDialog.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'

const auth = useAuthStore()
const { t } = useI18n({ useScope: 'global' })
const open = ref(false)
</script>
