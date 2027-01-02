import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'

it('keeps downloaded recitations when a new version takes over', async () => {
  const handlers = {}
  const deleted = []
  const names = ['athar-v3-static', 'athar-v3-pages', 'athar-offline-v1']
  const self = { addEventListener: (type, run) => { handlers[type] = run }, clients: { claim: vi.fn() } }
  const caches = { keys: async () => names, delete: async (name) => deleted.push(name) }
  new Function('self', 'caches', readFileSync('public/sw.js', 'utf8'))(self, caches)

  let done
  handlers.activate({ waitUntil: (promise) => { done = promise } })
  await done

  expect(deleted).toEqual(['athar-v3-static', 'athar-v3-pages'])
  expect(self.clients.claim).toHaveBeenCalled()
})
