import { ref } from 'vue'
import { savedHadithApi } from '@/api/savedHadith'

const SAVED_KEY = 'athar-hadith-saved'
const LAST_KEY = 'athar-hadith-last'
const SIZE_KEY = 'athar-hadith-ar-size'
const store = () => (typeof localStorage !== 'undefined' ? localStorage : null)
export const MAX_SAVED = 300

function read(key, fallback) {
  try {
    return JSON.parse(store()?.getItem(key) || '') ?? fallback
  } catch {
    return fallback
  }
}

function write(key, value) {
  try {
    store()?.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

const deviceList = () => {
  const rows = read(SAVED_KEY, [])
  return Array.isArray(rows) ? rows : []
}

// What is on screen: the device's list when signed out, the account's (held in memory only) when signed in.
export const savedList = ref(deviceList())
export const savedError = ref(false)
export const lastViewed = ref(read(LAST_KEY, null))
// Nothing chosen yet means the middle size; Number(null) would have made it the smallest.
const initialSize = Number(store()?.getItem(SIZE_KEY) ?? 1)
export const arabicSize = ref([0, 1, 2].includes(initialSize) ? initialSize : 1)

export const isSaved = id => savedList.value.some(row => String(row.id) === String(id))

export const bookSavedId = (book, number) => `book:${book}:${number}`

/** Where a saved id opens: a book narration, or otherwise a HadeethEnc number. */
export function savedRoute(id) {
  const [, book, n] = /^book:([a-z]+):([\d.]+)$/.exec(id) || []
  return { path: '/hadith', query: book ? { mode: 'books', book, n } : { id: String(id) } }
}

// The account the access token belongs to, '' when signed out.
function accountId() {
  try {
    const payload = store().getItem('access_token').split('.')[1]
    return String(JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).user_id || '')
  } catch {
    return ''
  }
}

let owner = ''
let loading = null
let queue = Promise.resolve()
let confirmed = [] // what the server holds for `owner`
const pending = new Map() // id -> row being saved, or null being removed

const without = (rows, id) => rows.filter(row => String(row.id) !== id)

function showAccount() {
  let rows = confirmed
  for (const [id, row] of pending) rows = row ? [row, ...without(rows, id)] : without(rows, id)
  savedList.value = rows
}

async function load(account) {
  const local = deviceList()
  let rows = null
  if (local.length) {
    try {
      rows = await savedHadithApi.add(local)
      store().removeItem(SAVED_KEY)
    } catch {
      // Refused or offline: it stays on the device and is offered again next time.
      if (account === owner) {
        savedError.value = true
        loading = null
      }
    }
  }
  rows ??= await savedHadithApi.list()
  if (account !== owner || account !== accountId()) return
  confirmed = rows
  showAccount()
}

/** Call before showing the list, and after logout: follows whoever is signed in now. */
export function syncSaved() {
  const account = accountId()
  if (account !== owner) {
    owner = account
    loading = null
    confirmed = []
    pending.clear()
    savedError.value = false
    savedList.value = account ? [] : deviceList()
  }
  if (!account) return Promise.resolve()
  loading ??= load(account).catch(() => {
    if (account !== owner) return
    savedError.value = true
    loading = null
  })
  return loading
}

async function send(account, id, row) {
  await syncSaved()
  if (account !== accountId()) return
  try {
    if (row) await savedHadithApi.add([row])
    else await savedHadithApi.remove(id)
    if (account !== owner) return
    confirmed = row ? [row, ...without(confirmed, id)] : without(confirmed, id)
  } catch {
    if (account !== owner) return
    savedError.value = true
  }
  // A later tap on the same hadith is still on its way: leave it showing.
  if (pending.get(id) === row) pending.delete(id)
  showAccount()
}

export function toggleSaved(item) {
  syncSaved()
  savedError.value = false
  const id = String(item.id)
  const row = isSaved(id) ? null : { id, title: String(item.title || '') }
  if (!owner) {
    savedList.value = row ? [row, ...savedList.value].slice(0, MAX_SAVED) : without(savedList.value, id)
    write(SAVED_KEY, savedList.value)
    return Promise.resolve()
  }
  pending.set(id, row)
  showAccount()
  const account = owner
  queue = queue.then(() => send(account, id, row))
  return queue
}

/** `arabic` is the source's own text, kept so that Continue reading can show how it begins. */
export function recordLast(item) {
  lastViewed.value = { id: String(item.id), title: String(item.title || ''), ...(item.arabic ? { arabic: String(item.arabic) } : {}) }
  write(LAST_KEY, lastViewed.value)
}

export function stepArabicSize(delta) {
  arabicSize.value = Math.min(2, Math.max(0, arabicSize.value + delta))
  store()?.setItem(SIZE_KEY, String(arabicSize.value))
}
