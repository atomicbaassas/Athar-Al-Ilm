import { onBeforeUnmount, ref } from 'vue'

export function useQuranShare(q) {
  const { router, selectedChapter, ayahs } = q

  const shareCopied = ref(false)

  let shareCopiedTimer = null

  async function copyShare(verse) {
    const ayah = ayahs.value.find((a) => a.verse === verse)
    const surahNumber = selectedChapter.value
    const text = [`${surahNumber}:${verse}`, ayah?.arabic, ayah?.translation]
      .filter(Boolean)
      .join('\n\n')
    try {
      if (navigator.share) {
        await navigator.share({ text })
      } else {
        await navigator.clipboard.writeText(text)
      }
      shareCopied.value = true
      if (shareCopiedTimer) clearTimeout(shareCopiedTimer)
      shareCopiedTimer = setTimeout(() => { shareCopied.value = false }, 2000)
    } catch {
      /* ignore */
    }
    syncShareQuery(verse)
  }

  function syncShareQuery(verse) {
    if (!selectedChapter.value) return
    router.replace({
      name: 'quran',
      query: {
        surah: String(selectedChapter.value),
        ...(verse ? { ayah: String(verse) } : {}),
      },
    })
  }

  onBeforeUnmount(() => {
    if (shareCopiedTimer) clearTimeout(shareCopiedTimer)
  })

  return {
    shareCopied,
    copyShare,
    syncShareQuery,
  }
}
