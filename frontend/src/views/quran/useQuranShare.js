import { onBeforeUnmount, ref } from 'vue'
import { experienceFrom } from '@/api/quran'

export function useQuranShare(q) {
  const { router, route, experience, selectedChapter, ayahs } = q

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
      syncShareQuery(verse)
      return false
    }
    syncShareQuery(verse)
    return true
  }

  function syncShareQuery(verse, { push = false } = {}) {
    if (!selectedChapter.value) return
    // The phone's surah list stays put while the recitation goes on.
    if (!push && q.onList?.()) return
    const current = route?.query || {}
    const query = { surah: String(selectedChapter.value) }
    if (verse) query.ayah = String(verse)

    const tab = experienceFrom(current.tab) || experienceFrom(experience?.value) || experienceFrom(current.mode)
    if (tab) query.tab = tab

    const inMushaf = experience?.value === 'read' && q.readView?.value === 'mushaf'
    if (inMushaf) {
      const page = Number(q.mushafPage?.value) || Number(current.page)
      if (page >= 1) query.page = String(page)
    }

    try {
      Promise.resolve(router[push ? 'push' : 'replace']({ name: 'quran', query })).catch(() => {})
    } catch {
      /* ignore */
    }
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
