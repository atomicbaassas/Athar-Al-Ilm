<template>
  <section class="relative isolate overflow-hidden bg-closing px-5 pt-[clamp(56px,6vw,88px)]">
    <div class="pattern-panel side end" aria-hidden="true"></div>
    <div class="pattern-panel side start" aria-hidden="true"></div>
    <div class="arch relative isolate mx-auto max-w-[760px] overflow-hidden bg-band px-[clamp(24px,6vw,88px)] pb-[clamp(56px,6vw,80px)] pt-[clamp(110px,13vw,170px)] text-center text-on-band">
      <div class="star" aria-hidden="true"></div>
      <p lang="ar" dir="rtl" class="m-0 font-arabic [word-spacing:0.2em] text-[clamp(26px,3.4vw,46px)] leading-loose text-highlight">{{ verses.alaq }}</p>
      <p class="mb-0 mt-3 text-base">{{ t('home.join.ref') }}</p>
      <h2 class="mb-0 mt-9 text-balance text-[clamp(34px,3.5vw,50px)] font-medium leading-[1.12] tracking-[-0.025em] text-white">{{ t('home.join.title') }}</h2>
      <p class="mx-auto mb-0 mt-[18px] max-w-[420px] text-balance text-lg">{{ t('home.join.lead') }}</p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <RouterLink v-if="!auth.isLoggedIn" to="/register" class="flex min-h-[56px] items-center rounded-full bg-white px-7 text-lg font-medium text-[#061238]">{{ t('nav.getStarted') }}</RouterLink>
        <RouterLink to="/learn" class="flex min-h-[54px] items-center rounded-full border border-on-band px-[26px] text-lg font-medium text-white">{{ t('home.startLearning') }}</RouterLink>
      </div>
    </div>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import verses from './verses.json'

const { t } = useI18n({ useScope: 'global' })
const auth = useAuthStore()
</script>

<style scoped>
.side { position: absolute; z-index: -1; bottom: 0; width: 316px; height: 312px; }
.side.end { right: 0; }
.side.start { left: 0; transform: scaleX(-1); }
.arch { border-radius: 999px 999px 0 0; }
.star { position: absolute; z-index: -1; top: clamp(22px, 2.6vw, 38px); left: 50%; width: clamp(72px, 8.4vw, 120px); aspect-ratio: 1; transform: translateX(-50%); background: url('@/assets/pattern/pattern-single.svg') center / contain no-repeat; }
@media (max-width: 1100px) { .side { display: none; } }
</style>
