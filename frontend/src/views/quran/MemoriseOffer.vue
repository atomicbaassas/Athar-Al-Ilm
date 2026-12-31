<!-- Shown under an ayah that passed the practice check. It only marks when the learner asks. -->
<template>
  <div class="mt-3">
    <p v-if="status === 'saved'" class="text-heading" role="status">
      {{ t('memorise.offer.saved') }}
      <RouterLink :to="{ path: '/quran/memorise', query: { surah } }" class="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
        {{ t('memorise.offer.view') }}
      </RouterLink>
    </p>
    <template v-else>
      <button type="button" class="athar-btn-secondary" :disabled="status === 'saving'" @click="save">
        {{ t('memorise.offer.button') }}
      </button>
      <p v-if="status === 'failed'" class="mt-2 text-danger" role="alert">{{ t('memorise.offer.failed') }}</p>
    </template>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink } from 'vue-router'
import { memoriseApi } from '@/api/memorise'

const props = defineProps({ surah: { type: Number, required: true }, ayah: { type: Number, required: true } })
const { t } = useI18n({ useScope: 'global' })
const status = ref('')

async function save() {
  const changed_at = new Date().toISOString()
  status.value = 'saving'
  try {
    await memoriseApi.addSurah(props.surah)
    await memoriseApi.mark(props.surah, [{ ayah: props.ayah, state: 'memorised', changed_at }])
    status.value = 'saved'
  } catch {
    status.value = 'failed'
  }
}
</script>
