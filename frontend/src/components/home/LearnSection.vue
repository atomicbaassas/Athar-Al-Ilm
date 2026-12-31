<template>
  <section id="learn" class="mx-auto flex max-w-[1440px] flex-wrap gap-x-20 gap-y-12 px-[clamp(20px,7vw,100px)] py-[clamp(64px,8vw,120px)]">
    <div class="min-w-0 flex-[1_1_340px]">
      <h2 class="m-0 text-[clamp(30px,3.4vw,46px)] font-medium leading-[1.15] tracking-[-0.02em] text-heading">{{ t('home.learn.title') }}</h2>
      <template v-if="main">
        <p class="mb-0 mt-5">{{ main.speaker ? t('home.learn.lead', { track: main.name, speaker: main.speaker, n: main.subjects.length }) : main.description }}</p>
        <RouterLink :to="`/learn/${main.slug}`" class="athar-btn-primary mt-7 min-h-[56px] whitespace-normal px-7 text-lg">{{ t('home.learn.start', { track: main.name }) }}</RouterLink>
        <div v-for="track in others" :key="track.slug" class="mt-12 rounded-lg bg-panel px-[26px] py-6">
          <h3 class="m-0 text-xl font-medium leading-[1.35] text-heading">{{ track.name }}</h3>
          <p class="mb-2 mt-1.5" lang="sw">{{ track.description }}</p>
          <RouterLink :to="`/learn/${track.slug}`" class="inline-flex min-h-11 items-center font-medium text-heading underline underline-offset-4 hover:text-link-hover">{{ t('home.learn.open') }}</RouterLink>
        </div>
      </template>
      <RouterLink v-else-if="failed" to="/learn" class="athar-btn-primary mt-7">{{ t('home.startLearning') }}</RouterLink>
    </div>

    <ol v-if="main" lang="sw" class="m-0 min-w-0 flex-[1.7_1_520px] list-none border-t border-heading p-0 [[data-theme=dark]_&]:border-[#6F82BC]">
      <li v-for="(subject, i) in main.subjects" :key="subject.slug" class="border-b border-divider">
        <RouterLink :to="`/learn/${main.slug}/${subject.slug}`" class="flex gap-5 py-[22px] text-heading hover:text-link-hover">
          <span class="flex-[0_0_32px] text-2xl leading-[1.35] text-quiet">{{ i + 1 }}</span>
          <span class="flex min-w-0 flex-[1_1_0] flex-wrap gap-x-6 gap-y-0.5">
            <span class="flex-[0_0_200px] text-2xl font-medium leading-[1.35]">{{ subject.title }}</span>
            <span class="flex-[1_1_260px] pt-[3px] text-body">{{ subject.description }}</span>
          </span>
        </RouterLink>
      </li>
    </ol>
    <div v-else-if="!failed" class="flex min-h-[320px] flex-[1.7_1_520px] items-center justify-center">
      <AtharLoader :label="t('home.learn.loading')" />
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import AtharLoader from '@/components/common/AtharLoader.vue'

const props = defineProps({
  tracks: { type: Array, default: null },
  failed: { type: Boolean, default: false },
})
const { t } = useI18n({ useScope: 'global' })
const main = computed(() => props.tracks?.[0])
const others = computed(() => props.tracks?.slice(1) || [])
</script>
