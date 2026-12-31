<!-- The one delete question. The default slot names what will be deleted. Render it with v-if. -->
<template>
  <AppDialog :title="title" :close-label="t('admin.common.close')" @close="$emit('close')">
    <slot />
    <p v-if="error" role="alert" class="mt-3 text-sm text-danger">{{ error }}</p>
    <template #actions>
      <button type="button" class="athar-btn-secondary" @click="$emit('close')">{{ t('admin.common.cancel') }}</button>
      <button type="button" class="athar-btn-danger" :disabled="busy" @click="$emit('confirm')">
        {{ t(busy ? 'admin.common.deleting' : 'admin.common.delete') }}
      </button>
    </template>
  </AppDialog>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import AppDialog from '@/components/common/AppDialog.vue'

defineProps({
  title: { type: String, required: true },
  busy: { type: Boolean, default: false },
  error: { type: String, default: '' },
})
defineEmits(['close', 'confirm'])
const { t } = useI18n({ useScope: 'global' })
</script>
