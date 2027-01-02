import { describe, it, expect } from 'vitest'
import { ESLint } from 'eslint'
import { fileURLToPath } from 'node:url'

const eslint = new ESLint({ cwd: fileURLToPath(new URL('.', import.meta.url)) })
const rulesFired = async (code, filePath) => {
  const [result] = await eslint.lintText(code, { filePath })
  return result.messages.map((m) => m.ruleId)
}

describe('project UI rules', () => {
  it('rejects dark: classes and accepts theme roles', async () => {
    expect(await rulesFired('<template><div class="bg-white dark:bg-black" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-dark-classes')
    expect(await rulesFired('<template><div :class="{ \'dark:bg-black\': on }" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-dark-classes')
    expect(await rulesFired('<template><div class="bg-card text-heading" /></template>', 'src/fake/Good.vue')).not.toContain('athar/no-dark-classes')
  })

  it('rejects hex colours in templates and accepts CSS variables', async () => {
    expect(await rulesFired('<template><div class="bg-[#fff]" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-hex-colours')
    expect(await rulesFired('<template><div :class="on ? \'bg-[#061238]\' : \'\'" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-hex-colours')
    expect(await rulesFired('<template><svg><path fill="#123456" /></svg></template>', 'src/fake/Bad.vue')).toContain('athar/no-hex-colours')
    expect(await rulesFired('<template><div :style="{ color: \'#fff\' }" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-hex-colours')
    expect(await rulesFired('<template><div class="bg-card" style="color: rgb(var(--text))" /></template>', 'src/fake/Good.vue')).not.toContain('athar/no-hex-colours')
  })

  it('rejects window.confirm and confirm() in src and accepts plain code', async () => {
    expect(await rulesFired('export const a = () => window.confirm("x")', 'src/fake/bad.js')).toContain('no-restricted-properties')
    expect(await rulesFired('export const a = () => confirm("x")', 'src/fake/bad.js')).toContain('no-restricted-globals')
    expect(await rulesFired('export const a = () => true', 'src/fake/good.js')).toEqual([])
  })

  it('rejects outline-none unless tabindex="-1", and accepts focus-visible outline', async () => {
    expect(await rulesFired('<template><button class="focus:outline-none" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-outline-none')
    expect(await rulesFired('<template><button class="focus:outline-hidden" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-outline-none')
    expect(await rulesFired('<template><div :class="\'focus:outline-none\'" /></template>', 'src/fake/Bad.vue')).toContain('athar/no-outline-none')
    expect(await rulesFired('<template><div class="outline-none" tabindex="-1" /></template>', 'src/fake/Good.vue')).not.toContain('athar/no-outline-none')
    expect(await rulesFired('<template><div class="outline-none" :tabindex="-1" /></template>', 'src/fake/Good.vue')).not.toContain('athar/no-outline-none')
    expect(await rulesFired('<template><button class="focus-visible:outline" /></template>', 'src/fake/Good.vue')).not.toContain('athar/no-outline-none')
  })
})
