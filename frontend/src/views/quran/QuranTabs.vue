<!-- The Quran band nav. Goes in PageHeader's `tabs` slot, here and on /quran/memorise. -->
<template>
  <nav ref="nav" class="no-scrollbar flex w-max max-w-none gap-1" :aria-label="t('quran.experience.label')">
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
  /** read | practice | dua | memorise (anything else selects none). */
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
  if (props.active !== 'memorise' && props.active !== 'dua') return emit('select', mode)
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
.quran-tab {
  @apply flex min-h-[50px] shrink-0 items-center justify-center rounded-t-control px-3 font-medium text-white no-underline;
  font-size: 0.9375rem;
  outline-offset: -3px;
}
@media (min-width: 768px) {
  .quran-tab { font-size: 1.0625rem; padding-inline: 26px; min-height: 54px; }
}
.quran-tab--on {
  @apply bg-page text-heading;
}
</style>
