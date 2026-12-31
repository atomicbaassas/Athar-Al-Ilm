<!-- One subject as an arch that fills with sunrise colours as its lessons are heard. -->
<template>
  <RouterLink :to="to" class="dock-item subject block leading-[1.35] text-heading" :class="{ untouched: !done }">
    <span class="dock-grow arch" aria-hidden="true">
      <span class="light" />
      <span v-if="finished" class="glow" />
      <span v-else class="veil" :style="{ height: done ? `calc(100% - ${percent}%)` : '101%' }">
        <svg class="wave" viewBox="0 0 240 10" preserveAspectRatio="none"><path d="M0 0H240V4Q225 9 210 4T180 4T150 4T120 4T90 4T60 4T30 4T0 4Z" /></svg>
      </span>
      <span class="say rest" :class="{ 'say--lit': percent > 50 }">
        <svg v-if="finished" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="tick"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        <svg v-else-if="!done" width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M5.5 3v14L17 10z" /></svg>
        <span v-else dir="ltr">{{ percent }}%</span>
      </span>
      <span class="say more" :class="{ 'say--lit': percent > 50 }">{{ hint }}</span>
    </span>
    <span class="mt-3 block break-words font-medium" dir="auto">{{ title }}</span>
    <span class="block text-body">{{ caption }}</span>
    <span class="sr-only">{{ percent }}%, {{ hint }}</span>
  </RouterLink>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  to: { type: [String, Object], required: true },
  title: { type: String, required: true },
  done: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
})
const { t } = useI18n()

const finished = computed(() => props.total > 0 && props.done >= props.total)
const percent = computed(() => {
  if (finished.value) return 100
  if (!props.done || !props.total) return 0
  return Math.min(99, Math.max(1, Math.round((props.done / props.total) * 100)))
})
const hint = computed(() => {
  if (finished.value) return t('dashboard.listenAgain')
  if (!props.done) return t('dashboard.start')
  return t('dashboard.left', { n: props.total - props.done })
})
const caption = computed(() => {
  if (finished.value) return t('dashboard.allHeard', { n: props.total })
  if (!props.done) return t('dashboard.lessonCount', props.total)
  return t('dashboard.doneOfTotal', { done: props.done, total: props.total })
})
</script>

<style scoped>
.arch { position: relative; isolation: isolate; display: block; height: 138px; overflow: hidden; border-radius: 999px 999px 0 0; background: rgb(var(--track)); }
.light { position: absolute; inset: 1px 1px 0; border-radius: inherit; background: linear-gradient(0deg, #E2574C 0%, #F78F5E 32%, #FDB93F 66%, #FFE6A6 100%); }
.glow { position: absolute; inset: 0; background: url('../../assets/pattern/pattern-tile-white.svg') center / 118px 118px; opacity: .5; transition: opacity .25s ease; }
.subject:hover .glow, .subject:focus-visible .glow { opacity: .16; }
.veil { position: absolute; left: -1px; right: -1px; top: 0; background: rgb(var(--track)); transition: height .7s cubic-bezier(.3,.7,.2,1); animation: sunrise 1.3s cubic-bezier(.3,.7,.2,1) backwards; }
.subject:nth-child(3n+2) .veil { animation-delay: .15s; }
.subject:nth-child(3n) .veil { animation-delay: .3s; }
@keyframes sunrise { from { height: 101%; } }
.wave { position: absolute; left: 0; top: calc(100% - 1px); width: 220%; height: 9px; transform: scaleY(.55); transform-origin: 50% 0; fill: rgb(var(--track)); }
.say { position: absolute; left: 0; right: 0; top: 44%; display: grid; place-items: center; color: rgb(var(--heading)); font-size: 19px; font-weight: 600; line-height: 1.2; text-align: center; transition: opacity .25s ease, transform .25s ease; }
.say--lit { color: #061238; }
.tick { color: #020A24; }
.more { font-size: 16px; opacity: 0; transform: translateY(8px); }
.subject:hover .rest, .subject:focus-visible .rest { opacity: 0; transform: translateY(-8px); }
.subject:hover .more, .subject:focus-visible .more { opacity: 1; transform: none; }
.subject:hover .wave, .subject:focus-visible .wave { animation: ripple 1.5s linear infinite; }
.subject.untouched:hover .veil, .subject.untouched:focus-visible .veil { height: 86% !important; }
@keyframes ripple { from { transform: translateX(0) scaleY(1); } to { transform: translateX(-27.2727%) scaleY(1); } }
@media (prefers-reduced-motion: reduce) {
  .veil, .wave, .subject:hover .wave, .subject:focus-visible .wave { animation: none; }
  .veil, .say { transition: none; }
}
</style>
