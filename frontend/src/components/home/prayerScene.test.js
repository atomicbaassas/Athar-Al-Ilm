// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createPrayerScene } from './prayerScene.js'
import { formatClockParts } from '@/composables/usePrayerTimes'

function scene(reduced) {
  vi.stubGlobal('matchMedia', () => ({ matches: reduced, addEventListener: vi.fn(), removeEventListener: vi.fn() }))
  const el = document.createElement('div')
  el.innerHTML = '<i class="stars"></i><i class="clouds"></i><i class="sun"></i><i class="moon"></i><i class="m-part" data-part="head"></i>'
  return el
}

describe('praying scene', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('stands still under reduced motion and still shows the picked prayer', () => {
    const raf = vi.fn(() => 1)
    vi.stubGlobal('requestAnimationFrame', raf)
    const el = scene(true)
    const onPosture = vi.fn()
    const engine = createPrayerScene(el, { onPosture })
    engine.pick(2)
    expect(raf).not.toHaveBeenCalled()
    expect(el.dataset.time).toBe('2')
    expect(onPosture).toHaveBeenLastCalledWith('stand')
    engine.stop()
  })

  it('stop() cancels the frame and removes the visibility listener', () => {
    vi.stubGlobal('requestAnimationFrame', () => 7)
    const cancel = vi.fn()
    vi.stubGlobal('cancelAnimationFrame', cancel)
    const add = vi.spyOn(document, 'addEventListener')
    const remove = vi.spyOn(document, 'removeEventListener')
    createPrayerScene(scene(false), {}).stop()
    expect(cancel).toHaveBeenLastCalledWith(7)
    expect(remove).toHaveBeenCalledWith('visibilitychange', add.mock.calls[0][1])
  })
})

it('keeps AM/PM apart from the shown clock time', () => {
  const parts = formatClockParts(new Date('2026-01-01T15:53:00Z'), 'UTC')
  expect(parts.time).toMatch(/^\d{1,2}:53$/)
})
