<template>
  <section class="mx-auto max-w-[1440px] px-[clamp(20px,7vw,100px)] pb-[clamp(64px,8vw,120px)]">
    <h2 class="mb-8 mt-0 text-[clamp(26px,2.6vw,36px)] font-medium leading-tight tracking-[-0.015em] text-heading">{{ t('home.status.title') }}</h2>
    <div class="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-x-10 gap-y-9">
      <div v-for="(edge, key) in COLUMNS" :key="key" class="border-t-[6px] pt-[18px]" :class="edge">
        <h3 class="mb-2 mt-0 text-xl font-medium text-heading">{{ t(`home.status.${key}`) }}</h3>
        <p class="m-0">{{ t(`home.status.${key}Text`) }}</p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

const COLUMNS = {
  ready: 'border-heading [[data-theme=dark]_&]:border-[#6F82BC]',
  building: 'border-[#64BFAE]',
  planned: 'border-divider',
}
const { t } = useI18n({ useScope: 'global' })
</script>
