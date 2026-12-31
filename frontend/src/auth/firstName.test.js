import { expect, it } from 'vitest'
import { firstName } from './firstName'

it.each([
  ['Amina Yusuf', 'Amina'],
  ['  bakr ', 'bakr'],
  ['Abdul Rahman Said', 'Abdul Rahman'],
  ['Abdulrahman Said', 'Abdulrahman'],
  ['عبد الله سالم', 'عبد الله'],
  ['أم كلثوم', 'أم كلثوم'],
  ['', ''],
  [null, ''],
])('%s is greeted as "%s"', (name, first) => expect(firstName(name)).toBe(first))
