import { watch, nextTick, onUnmounted } from 'vue'

// Open dialogs, oldest first. Only the last one answers the keyboard.
const open = []

const topDialog = () => [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].pop()

/**
 * Modal accessibility: Escape to close, body scroll lock, initial focus,
 * Tab stays inside, focus restore on close. Attach to the `v-if` ref that gates the dialog.
 * A dialog may open another one (a delete question over a form): each answers only while on top.
 *
 * Usage:
 *   const open = ref(false)
 *   useModalA11y(open, () => { open.value = false })
 *   <div v-if="open" role="dialog" aria-modal="true" ref="...">…
 */
export function useModalA11y(visible, close) {
  const me = {}
  let previouslyFocused = null

  function onKeydown(e) {
    if (open[open.length - 1] !== me) return
    if (e.key === 'Escape') {
      e.stopImmediatePropagation() // the dialog below must not see the same key press
      return close()
    }
    if (e.key !== 'Tab') return
    const dialog = topDialog()
    const found = [...(dialog?.querySelectorAll('a[href], button, input, select, textarea, [tabindex="0"]') || [])]
      .filter(el => !el.disabled && el.offsetParent)
    // Tab passes over the other radio buttons of a group that has one chosen.
    const chosen = new Set(found.filter(el => el.type === 'radio' && el.checked).map(el => el.name))
    const stops = found.filter(el => el.type !== 'radio' || el.checked || !chosen.has(el.name))
    if (!stops.length) return
    const edge = e.shiftKey ? stops[0] : stops[stops.length - 1]
    const outside = !dialog.contains(document.activeElement)
    if (!outside && document.activeElement !== edge && !(e.shiftKey && document.activeElement === dialog)) return
    e.preventDefault()
    ;(e.shiftKey ? stops[stops.length - 1] : stops[0]).focus()
  }

  function release() {
    const at = open.indexOf(me)
    if (at < 0) return
    open.splice(at, 1)
    if (!open.length) document.body.style.overflow = ''
    window.removeEventListener('keydown', onKeydown)
    previouslyFocused?.focus?.()
    previouslyFocused = null
  }

  watch(visible, (isOpen) => {
    if (typeof document === 'undefined') return
    if (!isOpen) return release()
    if (open.includes(me)) return
    open.push(me)
    previouslyFocused = document.activeElement
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeydown)
    // Focus the dialog so keyboard users land in it.
    nextTick(() => topDialog()?.focus())
  }, { immediate: true })

  // A dialog behind v-if goes away while still open.
  onUnmounted(release)
}
