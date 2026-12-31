<template>
  <!-- The box takes its size from the words, so the drawing can arrive later without a jump. -->
  <section class="scene">
    <PrayerScene v-if="mounted" ref="art" :prayer="prayer" @prayer="(i) => emit('prayer', i)" @progress="(i, part) => emit('progress', i, part)" />
    <div class="scene-text">
      <div class="words">
        <figure class="m-0">
          <p lang="ar" dir="rtl" class="m-0 w-fit font-arabic [word-spacing:0.2em] text-[clamp(30px,3.1vw,44px)] leading-[1.9] text-[#FFE3A3]">وَقُل رَّبِّ زِدْنِي عِلْمًا</p>
          <figcaption class="mt-1 text-base">{{ t('home.hero.gloss') }} <span class="whitespace-nowrap">{{ t('home.hero.ref') }}</span></figcaption>
        </figure>
        <h1 class="mb-0 mt-7 text-[clamp(38px,5vw,72px)] font-medium leading-[1.08] tracking-[-0.025em]">{{ t('home.hero.title1') }} <br />{{ t('home.hero.title2') }}</h1>
        <p class="mb-0 mt-5 max-w-[540px] text-pretty text-[clamp(17px,1.4vw,20px)]">{{ t('home.hero.lead') }}</p>
        <div class="mt-7 flex flex-wrap gap-3">
          <RouterLink to="/learn" class="flex min-h-[56px] items-center rounded-full bg-highlight px-7 text-lg font-medium text-on-highlight">{{ t('home.startLearning') }}</RouterLink>
          <RouterLink to="/quran" class="flex min-h-[54px] items-center rounded-full border border-white bg-[rgba(4,12,34,.42)] px-[26px] text-lg font-medium text-white">{{ t('home.hero.openQuran') }}</RouterLink>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { defineAsyncComponent, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const PrayerScene = defineAsyncComponent(() => import('./PrayerScene.vue'))

defineProps({ prayer: { type: Number, default: 0 } })
const emit = defineEmits(['prayer', 'progress'])
const { t } = useI18n({ useScope: 'global' })

const mounted = ref(false)
const art = ref(null)
onMounted(() => { mounted.value = true })

defineExpose({ pick: (i) => art.value?.pick(i) })
</script>

<style scoped>
.scene { position: relative; isolation: isolate; overflow: hidden; background: #061238; color: #FFFFFF; }
.scene-text { position: relative; max-width: 1440px; margin: 0 auto; min-height: 500px; padding: 44px clamp(20px, 7vw, 100px) 150px; }
.words { max-width: min(700px, 50vw); }
/* The drawing is not mirrored, so in Arabic the words stay on its empty side. */
[dir='rtl'] .words { margin-right: auto; margin-left: 0; }
@media (max-width: 1100px) { .words { max-width: 47vw; } }
@media (max-width: 760px) {
  .scene-text { min-height: 0; padding-top: 18px; padding-bottom: 390px; }
  .words { max-width: none; }
}
</style>
