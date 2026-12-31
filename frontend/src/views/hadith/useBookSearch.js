/**
 * Debounced UmmahAPI text search within one book (or across all books when
 * `collection` is absent). Text is only ever passed through to the source;
 * nothing is translated, paraphrased or generated. C-SRC.
 */
import { ref, watch } from 'vue'
import { ummahHadithApi } from '@/api/ummahHadith'

export function useBookSearch({ collection, query }) {
  const results = ref([])
  const loading = ref(false)
  const error = ref(false)
  let seq = 0
  let timer = null

  const run = async (text, mine) => {
    loading.value = true
    error.value = false
    try {
      const data = await ummahHadithApi.search({
        collection: collection.value || undefined,
        q: text,
        limit: 20,
      })
      if (mine !== seq) return
      results.value = data?.hadiths || []
    } catch {
      if (mine !== seq) return
      error.value = true
    } finally {
      if (mine === seq) loading.value = false
    }
  }

  watch(
    () => [collection.value, query.value],
    ([coll, text]) => {
      const mine = ++seq
      clearTimeout(timer)
      results.value = []
      loading.value = false
      error.value = false
      if (!text || text.trim().length < 3) return
      loading.value = true
      timer = setTimeout(() => run(text.trim(), mine), 300)
    },
  )

  return { results, loading, error }
}
