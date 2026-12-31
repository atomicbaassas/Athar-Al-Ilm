<template>
  <AppDialog
    v-if="current"
    class="announce"
    :title="current.title"
    :close-label="t('announce.close')"
    @close="close"
  >
    <BlockRenderer :blocks="current.content_blocks || []" />
    <template #actions>
      <button type="button" class="athar-btn-main" @click="close">
        {{ queue.length > 1 ? t('announce.next') : t('announce.close') }}
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { announcementsApi } from '@/api/announcements'
import AppDialog from '@/components/common/AppDialog.vue'
import BlockRenderer from '@/components/blocks/BlockRenderer.vue'

const route = useRoute()
const auth = useAuthStore()
const { t } = useI18n()

const queue = ref([])
const fetched = ref(false)
const viewed = new Set()

// Don't surface modals on full-screen chrome (admin / launch) pages.
const current = computed(() =>
  (!route.meta.fullScreen && queue.value.length) ? queue.value[0] : null
)

async function load() {
  if (fetched.value) return
  fetched.value = true
  try {
    queue.value = await announcementsApi.getActive()
  } catch {
    queue.value = []
  }
}

// Record a view the first time each announcement is actually shown.
watch(current, (a) => {
  if (a && !viewed.has(a.id)) {
    viewed.add(a.id)
    announcementsApi.recordView(a.id).catch(() => {})
  }
}, { immediate: true })

function close() {
  const a = queue.value[0]
  if (a) announcementsApi.dismiss(a.id).catch(() => {})
  queue.value.shift()  // reveal the next queued modal, if any
}

// Fetch once the user is logged in and their profile is loaded.
watch(
  () => auth.isLoggedIn && !!auth.user,
  (ready) => { if (ready) load() },
  { immediate: true },
)
</script>

<style scoped>
/* Announcements hold page blocks, so they get a wider pop-up than the default. */
.announce :deep([role='dialog']) { max-width: 42rem; }
</style>
