// Names that only make sense with the word after them, such as "Abdul Rahman" or "أم كلثوم".
const JOINED = /^(abd|abdul|abdu|abdal|abu|umm|ibn|bint|عبد|أبو|ابو|أم|ام|ابن|بنت)$/i

/** The name to greet someone by: "Amina Yusuf" gives "Amina", "عبد الله سالم" gives "عبد الله". */
export function firstName(name) {
  const words = String(name || '').trim().split(/\s+/)
  return words.slice(0, JOINED.test(words[0]) ? 2 : 1).join(' ')
}
