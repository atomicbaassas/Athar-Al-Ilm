<!-- The Quran band nav. Goes in PageHeader's `tabs` slot, here and on /quran/memorise. -->
<template>
  <nav ref="nav" class="flex gap-1" :aria-label="t('quran.experience.label')">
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
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter, RouterLink } from 'vue-router'
import { modesForExperience, saveExperience, saveModes } from '@/api/quran'

const props = defineProps({
  /** read | learn | listen | practice | memorise (anything else selects none). */
  active: { type: String, required: true },
})
const emit = defineEmits(['select'])
const MODES = ['read', 'learn', 'listen', 'practice']
const { t } = useI18n({ useScope: 'global' })
const router = useRouter()
const nav = ref(null)

// The reader takes `select`; any other page saves the mode and opens the reader in it.
function choose(mode) {
  if (props.active !== 'memorise') return emit('select', mode)
  saveExperience(mode)
  saveModes(modesForExperience(mode))
  router.push('/quran')
}

onMounted(() => nav.value?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }))
</script>

<style scoped>
.quran-tab {
  @apply flex min-h-[54px] shrink-0 items-center rounded-t-[10px] px-[26px] font-medium text-white no-underline;
  outline-offset: -3px;
}
.quran-tab--on {
  @apply bg-page text-heading;
}
</style>
