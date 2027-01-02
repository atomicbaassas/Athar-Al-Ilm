<!--
  The four Quran sections. Below 1024px: tabs on the title band. From 1024px: pill buttons beside the
  title. Give a PageHeader that holds them the class `quran-band` to turn it into that title row.
-->
<template>
  <nav ref="nav" class="quran-tabs no-scrollbar" :aria-label="t('quran.experience.label')">
    <component
      :is="tab.to ? RouterLink : 'button'"
      v-for="tab in TABS"
      :key="tab.key"
      v-bind="tab.to ? { to: tab.to } : { type: 'button' }"
      class="quran-tab"
      :class="{ 'quran-tab--on': active === tab.key }"
      :aria-current="active === tab.key ? 'page' : undefined"
      @click="tab.to || choose(tab.key)"
    >
      {{ t(tab.label) }}
    </component>
  </nav>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, RouterLink } from 'vue-router'
import { modesForExperience, saveExperience, saveModes } from '@/api/quran'

const props = defineProps({
  /** read | practice | dua | memorise (anything else selects none). The reader passes its own. */
  active: { type: String, required: true },
})
const emit = defineEmits(['select'])
const TABS = [
  { key: 'read', label: 'quran.experience.read' },
  { key: 'memorise', label: 'quran.experience.memorise', to: '/quran/memorise' },
  { key: 'practice', label: 'quran.experience.practice' },
  { key: 'dua', label: 'quran.dua.nav', to: '/quran/dua' },
]
const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const nav = ref(null)

// The reader takes `select`; any other page saves the mode and opens the reader in it.
function choose(mode) {
  if (props.active === 'read' || props.active === 'practice') return emit('select', mode)
  saveExperience(mode)
  saveModes(modesForExperience(mode))
  router.push({ path: '/quran', query: { tab: mode } })
}

function bringActiveIntoView() {
  nextTick(() => {
    nav.value?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  })
}

watch(() => props.active, bringActiveIntoView)
onMounted(bringActiveIntoView)
</script>

<style scoped>
@reference '../../assets/main.css';
.quran-tabs { @apply flex w-full justify-between gap-2; }
.quran-tab {
  @apply flex min-h-12 min-w-11 shrink-0 items-center justify-center border-0 border-b-[3px] border-solid border-transparent px-0.5 text-on-band no-underline;
  outline-offset: -3px;
}
.quran-tab--on { @apply border-highlight font-semibold text-white; }
@media (min-width: 1024px) {
  .quran-tabs { @apply w-auto flex-wrap justify-start; }
  .quran-tab { @apply min-h-11 rounded-full border border-field bg-card px-[18px] font-medium text-heading; }
  .quran-tab--on { @apply border-navy bg-navy text-on-navy; }
}
</style>

<style>
.quran-band .title-band > div:last-child { margin-top: 6px; }
@media (min-width: 1024px) {
  /* No band on a computer: the title and the sections share one row. */
  .quran-band { background: transparent; }
  .quran-band .pattern-band { display: none; }
  .quran-band .title-band {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 0;
    padding-block: 20px 0;
  }
  .quran-band .title-band h1 { color: rgb(var(--heading)); }
  .quran-band .title-band > div:last-child { margin: 0; overflow: visible; }
}
</style>
