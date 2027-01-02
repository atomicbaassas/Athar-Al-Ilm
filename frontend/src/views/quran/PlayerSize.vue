<!--
  The one button for the player's size. It sits in the same corner in every state and offers the next:
  the thin line becomes the bar, the bar the full screen, and the full screen the thin line.
-->
<template>
  <button type="button" data-size class="athar-icon-btn size" :aria-label="t(next.label)" :title="t(next.label)" @click="change">
    <i class="pi" :class="next.icon" aria-hidden="true" />
  </button>
</template>

<script setup>
import { computed, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { playerState, setPlayerState } from './playerState'

const NEXT = {
  hidden: { to: 'normal', label: 'quran.player.show', icon: 'pi-chevron-up' },
  normal: { to: 'open', label: 'quran.player.open', icon: 'pi-arrow-up-right-and-arrow-down-left-from-center' },
  open: { to: 'hidden', label: 'quran.player.hide', icon: 'pi-chevron-down' },
}

const props = defineProps({
  // The state of the player this button is drawn in.
  state: { type: String, required: true },
})
const { t } = useI18n({ useScope: 'global' })
const next = computed(() => NEXT[props.state] || NEXT.normal)

// The pressed button goes away with its player: the focus moves to the one that took its place.
// The full screen is a dialog and takes the focus itself.
async function change() {
  setPlayerState(next.value.to)
  await nextTick()
  if (playerState.value !== 'open') document.querySelector('.quran-player [data-size]')?.focus()
}
</script>
