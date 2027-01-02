import { inject, onBeforeUnmount, watch } from 'vue'

/**
 * Asks for the Tafsir of the rows on the screen or within 400px of it, never of a whole surah.
 * `listRef` holds the element around the rows. The component that provides the bag passes it
 * as `bag`, because it cannot inject its own.
 */
export function useVisibleTafsir(listRef, bag = inject('quranReader')) {
  const { modes, ayahs, loadTafsir } = bag
  let observer = null

  function stop() {
    observer?.disconnect()
    observer = null
  }

  function onSeen(entries) {
    for (const entry of entries) {
      if (entry.isIntersecting) loadTafsir(Number(entry.target.dataset.verse))
    }
  }

  // Started again for every new set of rows: a row kept from the last surah would not report twice.
  watch([listRef, ayahs, () => modes.tafsir], () => {
    stop()
    if (!modes.tafsir || !listRef.value || typeof IntersectionObserver === 'undefined') return
    observer = new IntersectionObserver(onSeen, { rootMargin: '400px 0px' })
    for (const row of listRef.value.querySelectorAll('[data-verse]')) observer.observe(row)
  }, { immediate: true, flush: 'post' })

  onBeforeUnmount(stop)
}
