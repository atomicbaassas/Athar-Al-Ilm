<template>
  <section class="mx-auto max-w-[1440px] px-[clamp(20px,7vw,100px)] pb-[clamp(40px,4.5vw,64px)] pt-[30px]">
    <ol v-dock="'prayerTimes'" class="times" :aria-label="t('home.times.label')">
      <li v-for="(row, i) in prayerRows" :key="row.id" class="dock-item min-w-0">
        <button type="button" class="w-full text-start text-heading" :class="{ 'font-semibold': ready && i === prayer }" :aria-pressed="ready && i === prayer ? 'true' : 'false'" @click="emit('pick', i)">
          <span class="bar" aria-hidden="true"><span :ref="(el) => { fills[i] = el }" class="fill"></span></span>
          <span class="time-row">
            <span class="dock-grow mini" aria-hidden="true" :style="{ background: SKY[row.id] }"></span>
            <span class="min-w-0">
              <span class="block text-[clamp(14px,1.3vw,18px)] leading-[1.3]">{{ t(`home.prayer.${row.id}`) }}</span>
              <time class="block text-[clamp(17px,2vw,28px)] leading-tight" :datetime="ready ? row.at.toISOString() : undefined">
                <template v-if="ready">{{ clock(row.at).time }}<span class="sr-only"> {{ clock(row.at).period }}</span></template>
                <template v-else>–:––</template>
              </time>
              <span class="rak block text-[15px] font-normal leading-[1.4] text-body">{{ t('home.times.rakahs', { n: RAKAHS[row.id] }) }}</span>
            </span>
          </span>
        </button>
      </li>
    </ol>

    <div class="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-divider pt-[18px]">
      <p class="m-0 text-xl font-medium text-heading">
        {{ ready ? countdown : '\u00a0' }}
        <span v-if="ready && schedule.currentId" class="ms-3 text-base font-normal text-body">{{ t('home.prayer.now') }} · {{ t(`home.prayer.${schedule.currentId}`) }}</span>
      </p>
      <p class="m-0 flex flex-wrap items-center gap-x-4 text-base">
        {{ t('home.times.place', { city: t(locationLabelKey) }) }}
        <button v-if="geoStatus !== 'resolved' && locationSource !== 'ip' && locationSource !== 'stored'" type="button" class="link" @click="requestIpLocation">{{ t('home.prayer.useLocation') }}</button>
        <button type="button" class="link" :aria-expanded="showCityPicker ? 'true' : 'false'" @click="showCityPicker = !showCityPicker">{{ t('home.prayer.changeCity') }}</button>
      </p>
    </div>

    <div v-if="showCityPicker" class="mt-3 flex flex-wrap gap-2" role="group" :aria-label="t('home.prayer.changeCity')">
      <button v-for="city in cityOptions" :key="city.id" type="button" class="athar-chip" :class="{ 'athar-chip--on': cityId === city.id }" :aria-pressed="cityId === city.id ? 'true' : 'false'" @click="selectCity(city)">{{ t(city.nameKey) }}</button>
    </div>
  </section>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatClockParts, usePrayerTimes } from '@/composables/usePrayerTimes'

const SKY = {
  fajr: 'linear-gradient(#0D1C52 0%, #2C3A86 46%, #7B66AE 74%, #FFC59A 100%)',
  dhuhr: 'linear-gradient(#1A5A9A 0%, #2A6EAC 46%, #66A8D6 74%, #CBE6F2 100%)',
  asr: 'linear-gradient(#235C8C 0%, #32709A 46%, #9DB9A6 74%, #FCD98F 100%)',
  maghrib: 'linear-gradient(#2A1A56 0%, #64285F 46%, #CB4A5C 74%, #FFB062 100%)',
  isha: 'linear-gradient(#030A26 0%, #0A1A4B 46%, #1D3172 74%, #33498F 100%)',
}
const RAKAHS = { fajr: 2, dhuhr: 4, asr: 4, maghrib: 3, isha: 4 }

defineProps({ prayer: { type: Number, default: 0 } })
const emit = defineEmits(['pick', 'next'])
const { t } = useI18n({ useScope: 'global' })
const {
  ready, timezone, schedule, prayerRows, prayerIds, countdownMs, locationSource, locationLabelKey,
  cityId, geoStatus, showCityPicker, cityOptions, selectCity, requestIpLocation,
} = usePrayerTimes()

const clock = (date) => formatClockParts(date, timezone.value)

const countdown = computed(() => {
  const minutes = Math.ceil(countdownMs.value / 60_000)
  const h = Math.floor(minutes / 60)
  return t(h ? 'home.times.inHours' : 'home.times.inMinutes', {
    name: t(`home.prayer.${schedule.value.nextId}`), h, m: minutes % 60,
  })
})

watch([ready, () => schedule.value.nextId], ([isReady, id]) => {
  if (isReady) emit('next', prayerIds.indexOf(id))
})

const fills = []
defineExpose({
  paint(i, part) {
    fills.forEach((el, k) => {
      if (el) el.style.transform = `scaleX(${k === i ? Math.max(0.02, part).toFixed(4) : 0})`
    })
  },
})
</script>

<style scoped>
.times { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: clamp(8px, 2vw, 28px); }
.bar { display: block; height: 4px; border-radius: 999px; overflow: hidden; background: rgb(var(--divider)); }
.fill { display: block; height: 100%; border-radius: 999px; background: rgb(var(--heading)); transform: scaleX(0); transform-origin: 0 50%; }
[data-theme='dark'] .bar { background: rgb(var(--track)); }
[data-theme='dark'] .fill { background: rgb(var(--progress)); }
[dir='rtl'] .fill { transform-origin: 100% 50%; }
.time-row { display: flex; align-items: flex-end; gap: 16px; margin-top: 18px; }
.mini { flex: 0 0 auto; width: 46px; height: 64px; border-radius: 999px 999px 0 0; }
.link { min-height: 44px; font-weight: 500; color: rgb(var(--heading)); text-decoration: underline; text-underline-offset: 4px; }
@media (max-width: 1100px) { .mini { display: none; } }
@media (max-width: 760px) {
  .time-row { flex-direction: column; align-items: flex-start; gap: 10px; margin-top: 14px; }
  .mini { display: block; width: 36px; height: 50px; }
  .rak { display: none; }
}
</style>
