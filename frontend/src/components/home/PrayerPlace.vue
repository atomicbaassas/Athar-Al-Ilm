<template>
  <div class="min-w-0 text-base">
    <p class="m-0 flex flex-wrap items-center gap-x-4">
      <span><slot /></span>
      <span class="flex flex-wrap gap-x-4">
        <button type="button" class="link" @click="useDeviceLocation">{{ t('home.prayer.useLocation') }}</button>
        <button type="button" class="link" :aria-expanded="showCityPicker ? 'true' : 'false'" @click="showCityPicker = !showCityPicker">{{ t('home.prayer.changeCity') }}</button>
      </span>
    </p>
    <p role="status" class="m-0">{{ message }}</p>
    <div v-if="showCityPicker" class="mt-3 flex flex-wrap gap-2" role="group" :aria-label="t('home.prayer.changeCity')">
      <button v-for="city in cityOptions" :key="city.id" type="button" class="athar-chip" :class="{ 'athar-chip--on': cityId === city.id }" :aria-pressed="cityId === city.id ? 'true' : 'false'" @click="selectCity(city)">{{ t(city.nameKey) }}</button>
    </div>
  </div>
</template>

<script setup>
/** Where the prayer times are for, and the two ways to change it. The slot names the place. */
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

// What usePrayerTimes() returned to the parent; it never changes.
const props = defineProps({ times: { type: Object, required: true } })
const { t } = useI18n({ useScope: 'global' })
const { cityId, geoStatus, showCityPicker, cityOptions, selectCity, useDeviceLocation } = props.times

const message = computed(() => ({
  locating: t('home.prayer.locating'),
  failed: t('home.prayer.locationFailed'),
})[geoStatus.value] || '')
</script>

<style scoped>
.link { min-height: 44px; font-weight: 500; color: rgb(var(--heading)); text-decoration: underline; text-underline-offset: 4px; }
</style>
