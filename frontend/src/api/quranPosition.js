import { progressApi } from './progress'

const STORAGE_POSITION = 'athar-quran-position'
const POSITION_DELAY = 5000
let positionTimer = null

function loadSavedPosition() {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw = localStorage.getItem(STORAGE_POSITION)
    if (!raw) return null
    const pos = JSON.parse(raw)
    const chapter = Number(pos?.chapter)
    const verse = Number(pos?.verse)
    if (!chapter || chapter < 1 || chapter > 114) return null
    return { chapter, verse: verse >= 1 ? verse : 1 }
  } catch {
    return null
  }
}

export function savePosition(chapter, verse) {
  if (typeof localStorage === 'undefined') return
  const position = { chapter: Number(chapter), verse: Number(verse) || 1 }
  localStorage.setItem(STORAGE_POSITION, JSON.stringify(position))
  // Recitation moves an ayah every few seconds: the account gets the place it settles on.
  clearTimeout(positionTimer)
  if (!localStorage.getItem('access_token')) return
  positionTimer = setTimeout(() => {
    if (localStorage.getItem('access_token')) progressApi.saveQuranPosition(position).catch(() => {})
  }, POSITION_DELAY)
}

/** Where to carry on: the account's place when signed in, otherwise this device's. */
export async function resumePosition() {
  if (typeof localStorage !== 'undefined' && localStorage.getItem('access_token')) {
    try {
      const { quran_position: position } = await progressApi.getProgress()
      if (position) return position
    } catch { /* offline: this device's place still works */ }
  }
  return loadSavedPosition()
}

/** On logout: the next person on this device starts fresh. */
export function clearSavedPosition() {
  clearTimeout(positionTimer)
  if (typeof localStorage !== 'undefined') localStorage.removeItem(STORAGE_POSITION)
}
