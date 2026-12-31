import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { onBeforeRouteLeave } from 'vue-router'

const serialize = (value) => JSON.stringify(value ?? null)

// Dirty tracking for editor forms. `sources()` returns { key: value } for every
// piece of editable state. A key is compared against the baseline stored by
// markClean(); a key with no baseline yet is not dirty, so nothing counts as
// unsaved before the record has loaded.
//
// Installs a route-leave confirm and a beforeunload prompt. Call from setup().
export function useUnsavedChanges(sources) {
  const { t } = useI18n()
  const baseline = ref({})

  function isDirty(key) {
    if (!(key in baseline.value)) return false
    const current = sources()
    return key in current && serialize(current[key]) !== baseline.value[key]
  }

  const dirty = computed(() => Object.keys(sources()).some(isDirty))

  // Record the current state (or one key) as the saved state.
  function markClean(key) {
    const current = sources()
    const next = { ...baseline.value }
    for (const [k, value] of Object.entries(current)) {
      if (key === undefined || k === key) next[k] = serialize(value)
    }
    baseline.value = next
  }

  onBeforeRouteLeave((_to, _from, next) => {
    if (dirty.value && !window.confirm(t('admin.common.unsavedChanges'))) return next(false)
    next()
  })

  function onBeforeUnload(event) {
    if (!dirty.value) return
    event.preventDefault()
    event.returnValue = ''
  }

  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))

  return { dirty, isDirty, markClean }
}

// Blank number inputs arrive as '' (v-model.number), which the API rejects.
// numberOrUndefined drops the key from the payload; numberOrNull clears a
// nullable field.
export function numberOrUndefined(value) {
  if (value === '' || value === null || value === undefined) return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

export function numberOrNull(value) {
  return numberOrUndefined(value) ?? null
}
