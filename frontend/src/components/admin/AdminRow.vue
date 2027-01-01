<!--
  One row of an admin list. The whole row opens the record (`to`, or the `open` event).
  Slots: lead (picture or letter), badges (AdminPill), side (figures, hidden on phones), menu (AdminMenuItem list), default (extra line).
-->
<template>
  <li class="relative flex min-h-[72px] items-center gap-3 px-4 py-3 first:rounded-t-card last:rounded-b-card hover:bg-page sm:gap-4 sm:px-5">
    <div v-if="$slots.lead" class="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-control bg-panel font-medium text-heading"><slot name="lead" /></div>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <component
          :is="to ? RouterLink : 'button'"
          v-bind="to ? { to } : { type: 'button' }"
          class="min-w-0 max-w-full line-clamp-2 text-start sm:block sm:truncate font-medium text-heading after:absolute after:inset-0"
          @click="$emit('open')"
        >{{ title }}</component>
        <slot name="badges" />
      </div>
      <p v-if="subtitle" class="mt-0.5 truncate text-sm text-body">{{ subtitle }}</p>
      <slot />
    </div>
    <div v-if="$slots.side" class="relative hidden shrink-0 items-center gap-6 text-sm text-body md:flex"><slot name="side" /></div>
    <AdminMenu v-if="$slots.menu" :label="t('admin.common.actionsFor', { name: title })"><slot name="menu" /></AdminMenu>
  </li>
</template>

<script setup>
import { RouterLink } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AdminMenu from './AdminMenu.vue'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
  to: { type: [String, Object], default: null },
})
defineEmits(['open'])
const { t } = useI18n({ useScope: 'global' })
</script>
