<template>
  <section id="sources" class="mx-auto flex max-w-[1440px] flex-wrap gap-x-20 gap-y-10 px-[clamp(20px,7vw,100px)] py-[clamp(64px,8vw,120px)]">
    <div class="min-w-0 flex-[1_1_340px]">
      <h2 class="m-0 text-[clamp(30px,3.4vw,46px)] font-medium leading-[1.15] tracking-[-0.02em] text-heading">{{ t('home.sources.title') }}</h2>
      <p class="mb-3 mt-5">{{ t('home.sources.lead') }}</p>
      <RouterLink to="/contributors" class="inline-flex min-h-11 items-center font-medium text-heading underline underline-offset-4 hover:text-link-hover">{{ t('home.sources.all') }}</RouterLink>
    </div>
    <dl class="m-0 min-w-0 flex-[1.7_1_520px] border-t border-heading [[data-theme=dark]_&]:border-[#6F82BC]">
      <div v-for="row in rows" :key="row.label" class="flex flex-wrap gap-x-6 gap-y-0.5 border-b border-divider py-5">
        <dt class="flex-[0_0_200px]">{{ row.label }}</dt>
        <dd class="m-0 flex-[1_1_280px] font-medium text-heading">{{ row.value }}</dd>
      </div>
    </dl>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({ tracks: { type: Array, default: null } })
const { t, locale } = useI18n({ useScope: 'global' })

const rows = computed(() => {
  const teachers = [...new Set((props.tracks || []).map((track) => track.speaker).filter(Boolean))]
  return [
    teachers.length && { label: t('home.sources.taughtBy'), value: new Intl.ListFormat(locale.value).format(teachers) },
    { label: t('home.sources.quranText'), value: t('home.sources.quranTextValue') },
    { label: t('home.sources.recitation'), value: t('home.sources.recitationValue') },
  ].filter(Boolean)
})
</script>
