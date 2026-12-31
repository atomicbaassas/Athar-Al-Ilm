import { computed, reactive, ref } from 'vue'
import { memoriseApi } from '@/api/memorise'

export const NEXT_STATE = { new: 'memorised', memorised: 'review', review: 'new' }

export const daysLeft = (total, memorised, goal) => Math.ceil((total - memorised) / goal)

/**
 * The learner's record. A tap shows at once: what is on screen is the last server
 * answer with the unsent changes on top, so a failed save falls back by itself.
 */
export function useMemoriseRecord(onError) {
  const overview = ref(null)
  const details = reactive({})
  const pending = ref([])
  let chain = Promise.resolve()

  // One request at a time, in the order of the taps.
  function send(change, request, apply) {
    pending.value.push(change)
    chain = chain.then(async () => {
      try {
        apply(await request())
      } catch {
        onError(change)
      }
      pending.value.shift()
    })
  }

  function mark(surah, ayah, state) {
    const marks = [{ ayah, state, changed_at: new Date().toISOString() }]
    send({ surah, ayah, state }, () => memoriseApi.mark(surah, marks), (answer) => { details[surah] = answer })
  }

  function setGoal(goal) {
    send({ goal }, () => memoriseApi.setGoal(goal), (answer) => { overview.value = answer })
  }

  const goal = computed(() => (
    pending.value.findLast((c) => c.goal)?.goal ?? overview.value?.daily_goal ?? 2
  ))

  function marksOf(surah) {
    const marks = { ...details[surah]?.marks }
    for (const c of pending.value) if (c.surah === surah) marks[c.ayah] = c.state
    return marks
  }

  function summary(surah) {
    const saved = details[surah] || overview.value?.surahs.find((s) => s.surah === surah)
    if (!details[surah]) return saved
    const states = Object.values(marksOf(surah))
    return {
      surah,
      total: saved.total,
      memorised: states.filter((s) => s !== 'new').length,
      review: states.filter((s) => s === 'review').length,
    }
  }

  return { overview, details, goal, mark, setGoal, marksOf, summary }
}
