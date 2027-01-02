<!-- The Quran band nav. Goes in PageHeader's `tabs` slot, here and on /quran/memorise. -->
<template>
  <nav ref="nav" class="no-scrollbar flex w-max max-w-none gap-1" :aria-label="t('quran.experience.label')">
    <button
      v-for="mode in MODES"
      :key="mode"
      type="button"
      class="quran-tab"
      :class="{ 'quran-tab--on': active === mode }"
      :aria-current="active === mode ? 'page' : undefined"
      @click="choose(mode)"
    >
      {{ t(`quran.experience.${mode}`) }}
    </button>
    <RouterLink
      to="/quran/dua"
      class="quran-tab"
      :class="{ 'quran-tab--on': active === 'dua' }"
      :aria-current="active === 'dua' ? 'page' : undefined"
    >
      {{ t('quran.dua.nav') }}
    </RouterLink>
    <RouterLink
      to="/quran/memorise"
      class="quran-tab"
      :class="{ 'quran-tab--on': active === 'memorise' }"
      :aria-current="active === 'memorise' ? 'page' : undefined"
    >
      {{ t('quran.experience.memorise') }}
    </RouterLink>
  </nav>
</template>

<script setup>
import { nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, RouterLink } from 'vue-router'
import { modesForExperience, saveExperience, saveModes } from '@/api/quran'

const props = defineProps({
  /** read | learn | listen | practice | dua | memorise (anything else selects none). */
  active: { type: String, required: true },
})
const emit = defineEmits(['select'])
const MODES = ['read', 'learn', 'listen', 'practice']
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
  @apply flex min-h-[50px] shrink-0 items-center rounded-t-control px-4 font-medium text-white no-underline;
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
