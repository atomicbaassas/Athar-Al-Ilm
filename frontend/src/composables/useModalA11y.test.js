// @vitest-environment jsdom
import { describe, it, expect, vi } from 'vitest'
import { effectScope, ref, nextTick } from 'vue'
import { useModalA11y } from './useModalA11y'

const escape = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

describe('useModalA11y', () => {
  it('closes only the dialog on top, and keeps the page still until the last one closes', async () => {
    const form = ref(false)
    const question = ref(false)
    const closeForm = vi.fn(() => { form.value = false })
    const closeQuestion = vi.fn(() => { question.value = false })
    const scope = effectScope()
    scope.run(() => { useModalA11y(form, closeForm); useModalA11y(question, closeQuestion) })

    form.value = true
    await nextTick()
    question.value = true
    await nextTick()

    escape()
    await nextTick()
    expect(closeQuestion).toHaveBeenCalledTimes(1)
    expect(closeForm).not.toHaveBeenCalled()
    expect(document.body.style.overflow).toBe('hidden')

    escape()
    await nextTick()
    expect(closeForm).toHaveBeenCalledTimes(1)
    expect(document.body.style.overflow).toBe('')
    scope.stop()
  })
})
