import { onMounted, onUnmounted, ref } from 'vue'

/** True from 1024px, where the reader has room for the list and the side panel. */
export function useWide() {
  const wide = ref(false)
  let media = null
  const onChange = (event) => { wide.value = event.matches }
  // After mounting, so the prerendered page and the first client render agree.
  onMounted(() => {
    media = window.matchMedia?.('(min-width: 1024px)')
    if (!media) return
    wide.value = media.matches
    media.addEventListener('change', onChange)
  })
  onUnmounted(() => media?.removeEventListener('change', onChange))
  return wide
}
