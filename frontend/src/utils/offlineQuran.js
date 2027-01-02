/**
 * Keeps a surah's recitation and text on the device. Import it only when used: `await import(...)`.
 * Files go in Cache Storage under the exact URL the player asks for; IndexedDB lists the downloads.
 * Nothing here belongs to an account, so signing out leaves it alone.
 */
import {
  QURAN_EDITIONS,
  QURAN_RECITERS,
  ayahAudioUrl,
  chapterFileUrls,
  chapterRecitationUrl,
  quranChapterUrl,
  quranInfoUrl,
  reciterHasTiming,
} from '../api/quran.js'

export const OFFLINE_CACHE = 'athar-offline-v1'
const DB_NAME = 'athar-offline'
const STORE = 'downloads'
const AT_ONCE = 3
const SAMPLES = 5
/** The build's list of the app's own files (scripts/offlineShell.js). */
const APP_LIST = '/offline-shell.json'
const APP_PAGE = '/quran'

/** Codes: offline, full, cancelled, source, unsupported. */
const failure = (code, cause) => Object.assign(new Error(`Offline Quran: ${code}`, { cause }), { code })

function toFailure(err) {
  if (typeof err?.code === 'string') return err
  if (err?.name === 'QuotaExceededError') return failure('full', err)
  return failure(err instanceof SyntaxError ? 'source' : 'unsupported', err)
}

const absolute = (url) => new URL(url, location.origin).href

function findReciter(id) {
  const reciter = QURAN_RECITERS.find(r => r.id === id)
  if (!reciter) throw failure('source')
  return reciter
}

// ---- The list of downloads (IndexedDB) ----

async function database(mode, run) {
  const conn = await new Promise((resolve, reject) => {
    const open = indexedDB.open(DB_NAME, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' })
    open.onsuccess = () => resolve(open.result)
    open.onerror = () => reject(open.error)
  })
  try {
    return await new Promise((resolve, reject) => {
      const tx = conn.transaction(STORE, mode)
      const request = run(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(request.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    conn.close()
  }
}

const readAll = () => database('readonly', s => s.getAll())
const write = (record) => database('readwrite', s => s.put(record))

/** One change to the list at a time, so a removal sees every download that needs a file. */
let turn = Promise.resolve()
function locked(task) {
  const run = turn.then(task)
  turn = run.catch(() => {})
  return run
}

async function openCache() {
  // Private windows and insecure pages either lack these or refuse to open them.
  try {
    if (!globalThis.caches || !globalThis.indexedDB) throw new Error('missing')
    const cache = await caches.open(OFFLINE_CACHE)
    await readAll()
    return cache
  } catch (err) {
    throw failure('unsupported', err)
  }
}

export const isOfflineSupported = () => openCache().then(() => true, () => false)

const cachedUrls = async (cache) => new Set((await cache.keys()).map(r => r.url))

const storedSize = async (cache, url) => Number((await cache.match(url))?.headers.get('content-length')) || 0

// ---- The network ----

let busy = 0
const waiting = []

/** At most AT_ONCE requests at a time, across every download. */
async function limited(task) {
  if (busy < AT_ONCE) busy += 1
  else await new Promise(resolve => waiting.push(resolve))
  try {
    return await task()
  } finally {
    const next = waiting.shift()
    if (next) next()
    else busy -= 1
  }
}

async function readBody(res, onPart) {
  const size = Number(res.headers.get('content-length'))
  if (!onPart || !size || !res.body) return res.blob()
  const reader = res.body.getReader()
  const parts = []
  let got = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return new Blob(parts)
    parts.push(value)
    got += value.length
    onPart(Math.min(got / size, 1))
  }
}

/**
 * The whole file as a plain 200 reply, ready to store. `page` expects a web page; `fresh` passes by
 * every stored copy, the service worker's too.
 */
async function fetchFile(url, signal, onPart, { page = false, fresh = page } = {}) {
  try {
    const res = await fetch(url, { mode: 'cors', signal, ...(fresh && { cache: 'no-store' }) })
    const type = res.headers.get('content-type') || 'application/octet-stream'
    // A missing file can be answered with the home page, so a web page is never a recitation.
    if (res.status !== 200 || (!page && type.includes('text/html'))) throw failure('source')
    const body = await readBody(res, onPart)
    return new Response(body, { headers: { 'Content-Type': type, 'Content-Length': String(body.size) } })
  } catch (err) {
    if (err.code === 'source') throw err
    throw failure(signal?.aborted ? 'cancelled' : 'offline', err)
  }
}

/** The app's files that the Quran and Downloads pages need, and their size together. */
async function appFiles(signal) {
  const res = await fetchFile(absolute(APP_LIST), signal, undefined, { fresh: true })
  const { bytes, files } = await res.json()
  if (!Array.isArray(files)) throw failure('source')
  return { bytes: Number(bytes) || 0, files: files.map(absolute) }
}

/** What the app's own files add to a first download; 0 once one is stored, or when unknown. */
export async function appSize() {
  try {
    return (await listDownloads()).length ? 0 : (await appFiles()).bytes
  } catch {
    return 0
  }
}

async function headSize(url) {
  let res
  try {
    res = await limited(() => fetch(url, { method: 'HEAD', mode: 'cors' }))
  } catch (err) {
    throw failure('offline', err)
  }
  const size = Number(res.headers.get('content-length'))
  if (res.status !== 200 || !size) throw failure('source')
  return size
}

/** About how many bytes the recitation of a surah takes. */
export async function estimateSize({ surah, reciter }) {
  try {
    const voice = findReciter(reciter)
    if (voice.chapterAudioBase) return await headSize(absolute(chapterFileUrls(surah, voice).audio))
    const text = await limited(() => fetchFile(absolute(quranChapterUrl(QURAN_EDITIONS.ar.id, surah))))
    const lengths = (await text.json()).data?.chapter?.map(v => v.text.length)
    if (!lengths?.length) throw failure('source')
    const last = lengths.length - 1
    const picks = [...new Set(Array.from({ length: SAMPLES }, (_, i) => Math.round((i * last) / (SAMPLES - 1))))]
    const sizes = await Promise.all(picks.map(i => headSize(absolute(ayahAudioUrl(surah, i + 1, voice)))))
    const sum = (list) => list.reduce((a, b) => a + b, 0)
    return Math.round((sum(sizes) / sum(picks.map(i => lengths[i]))) * sum(lengths))
  } catch (err) {
    throw toFailure(err)
  }
}

// ---- Downloading ----

/** Running downloads by `surah:reciter`. */
const jobs = new Map()

/** Every URL a download needs besides the app's own: the text first, then the recitation. */
function filesFor(voice, surah, ayahCount, translations) {
  const text = [
    quranInfoUrl(),
    ...['ar', ...translations].map(lang => quranChapterUrl(QURAN_EDITIONS[lang].id, surah)),
  ]
  let audio
  if (voice.chapterAudioBase) {
    const urls = chapterFileUrls(surah, voice)
    text.push(urls.timing)
    audio = [urls.audio]
  } else {
    if (reciterHasTiming(voice)) text.push(chapterRecitationUrl(surah, voice.wordSyncId))
    audio = Array.from({ length: ayahCount }, (_, i) => ayahAudioUrl(surah, i + 1, voice))
  }
  return { text: text.map(absolute), audio: audio.map(absolute) }
}

async function run(job, { id, surah, reciter, translation }) {
  const cancel = job.stop.signal
  // Also stops the other requests after the first failure.
  const halt = new AbortController()
  cancel.addEventListener('abort', () => halt.abort())
  try {
    const voice = findReciter(reciter)
    const cache = await openCache()

    // The surah list says how many ayat there are, so it comes first.
    const infoUrl = absolute(quranInfoUrl())
    const info = await cache.match(infoUrl) || await limited(() => fetchFile(infoUrl, cancel))
    const ayahCount = (await info.clone().json()).data?.chapters?.find(c => c.chapter === surah)?.verses?.length
    if (!ayahCount) throw failure('source')
    const page = absolute(APP_PAGE)
    const app = [...(await appFiles(cancel)).files, page]

    const { record, audio } = await locked(async () => {
      const all = await readAll()
      const old = all.find(r => r.id === id)
      // Not awaited: some browsers ask the learner first.
      if (!all.length) navigator.storage?.persist?.().catch(() => {})
      const translations = [...new Set([
        ...(old?.translations || []),
        ...(translation === 'en' || translation === 'sw' ? [translation] : []),
      ])]
      const needed = filesFor(voice, surah, ayahCount, translations)
      const next = {
        id, surah, reciter, translations, ayahCount, app,
        files: [...app, ...needed.text, ...needed.audio],
        // The app's files of an older version of the site, kept until this version is all here.
        stale: [...(old?.stale || []), ...(old?.app || [])].filter(url => !app.includes(url)),
        sizes: old?.sizes || {},
      }
      // Listed before the first file, so removing another download keeps the files shared with this one.
      await write(next)
      return { record: next, audio: new Set(needed.audio) }
    })

    const present = await cachedUrls(cache)
    const stored = new Map()
    for (const url of record.files) {
      if (present.has(url)) stored.set(url, record.sizes[url] || await storedSize(cache, url))
    }

    let part = 0
    const emit = () => {
      const heard = [...audio].filter(url => stored.has(url)).length
      job.progress = {
        stored: stored.size,
        total: record.files.length,
        bytes: [...stored.values()].reduce((a, b) => a + b, 0),
        fraction: Math.min((heard + part) / audio.size, 1),
      }
      job.listeners.forEach(listener => listener(job.progress))
    }
    emit()

    // A reciter with one file a surah needs progress inside that file.
    const onPart = (done) => { part = done; emit() }
    const todo = record.files.filter(url => url !== page && !stored.has(url))
    let error
    const worker = async () => {
      while (todo.length && !halt.signal.aborted) {
        const url = todo.shift()
        await limited(async () => {
          if (halt.signal.aborted) return
          const report = voice.chapterAudioBase && audio.has(url) ? onPart : undefined
          const res = url === infoUrl ? info : await fetchFile(url, halt.signal, report)
          const size = Number(res.headers.get('content-length'))
          await cache.put(url, res)
          if (report) part = 0
          stored.set(url, size)
          emit()
        })
      }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, () => worker().catch((err) => {
      error ??= err
      halt.abort()
    })))
    // The page is stored last, so a stored page has its files.
    if (record.files.every(url => url === page || stored.has(url))) {
      try {
        const res = await fetchFile(page, halt.signal, undefined, { page: true })
        const size = Number(res.headers.get('content-length'))
        await cache.put(page, res)
        stored.set(page, size)
        emit()
      } catch (err) {
        error ??= err
      }
    }

    record.sizes = Object.fromEntries(stored)
    // Full storage may refuse this too; the sizes are then read from the cache.
    await locked(() => write(record)).catch(() => {})

    // Ready only when the cache confirms every file, and no request for one failed.
    const confirmed = await cachedUrls(cache)
    if (error || !record.files.every(url => confirmed.has(url))) {
      throw cancel.aborted ? failure('cancelled') : error || failure('full')
    }
    await locked(async () => {
      const others = (await readAll()).filter(r => r.id !== id)
      const needed = new Set([...record.files, ...others.flatMap(r => [...r.files, ...r.stale])])
      await Promise.all(record.stale.filter(url => !needed.has(url)).map(url => cache.delete(url)))
      record.stale = []
      await write(record)
    }).catch(() => {})
  } catch (err) {
    throw cancel.aborted ? failure('cancelled', err) : toFailure(err)
  }
}

/**
 * Downloads, or resumes, one surah by one reciter; `translation` is 'en', 'sw' or 'none'.
 * A second call for the same surah and reciter joins the running download, and aborting
 * the signal of either stops it. Resolves with the download as `getDownload` gives it.
 */
export function downloadSurah({ surah, reciter, translation = 'none', signal, onProgress }) {
  if (signal?.aborted) return Promise.reject(failure('cancelled'))
  const chapter = Number(surah)
  const id = `${chapter}:${reciter}`
  let job = jobs.get(id)
  const joined = Boolean(job)
  if (!job) {
    job = { translation, stop: new AbortController(), listeners: new Set(), progress: null }
    jobs.set(id, job)
    job.promise = run(job, { id, surah: chapter, reciter, translation })
      .finally(() => jobs.delete(id))
      .then(() => getDownload({ surah: chapter, reciter }))
  }
  if (onProgress) {
    job.listeners.add(onProgress)
    if (job.progress) onProgress(job.progress)
  }
  signal?.addEventListener('abort', () => job.stop.abort(), { once: true })
  if (joined && translation !== 'none' && translation !== job.translation) {
    // The running download lacks this translation: fetch it afterwards.
    return job.promise.then(() => downloadSurah({ surah, reciter, translation, signal, onProgress }))
  }
  return job.promise
}

// ---- Listing and removing ----

/**
 * Every download, checked against the cache: one whose files the browser removed is `partial`.
 * A file that downloads share counts in the first one only, so the bytes add up to the space used.
 */
export async function listDownloads() {
  let cache
  try {
    cache = await openCache()
  } catch {
    return []
  }
  const records = (await readAll()).sort((a, b) => a.surah - b.surah || a.reciter.localeCompare(b.reciter))
  const present = await cachedUrls(cache)
  const counted = new Set()
  const list = []
  for (const { id, surah, reciter, translations, ayahCount, files, sizes } of records) {
    let stored = 0
    let bytes = 0
    for (const url of files) {
      if (!present.has(url)) continue
      stored += 1
      if (counted.has(url)) continue
      counted.add(url)
      bytes += sizes[url] || await storedSize(cache, url)
    }
    let state = stored === files.length ? 'ready' : 'partial'
    if (jobs.has(id)) state = 'downloading'
    list.push({ surah, reciter, translations, ayahCount, stored, total: files.length, bytes, state })
  }
  return list
}

export async function getDownload({ surah, reciter }) {
  const list = await listDownloads()
  return list.find(d => d.surah === Number(surah) && d.reciter === reciter) || null
}

/**
 * The service worker copies the text and timings it serves into its own caches: those go too.
 * The app's own files stay there, as on any visit.
 */
async function dropCopies(urls) {
  for (const name of await caches.keys()) {
    if (name === OFFLINE_CACHE) continue
    const other = await caches.open(name)
    await Promise.all(urls.map(url => other.delete(url, { ignoreVary: true })))
  }
}

/** Stops the download if it is running, then deletes the files no other download needs. */
export async function removeDownload({ surah, reciter }) {
  const id = `${Number(surah)}:${reciter}`
  const job = jobs.get(id)
  if (job) {
    job.stop.abort()
    await job.promise.catch(() => {})
  }
  let cache
  try {
    cache = await openCache()
  } catch {
    return
  }
  await locked(async () => {
    const records = await readAll()
    const record = records.find(r => r.id === id)
    if (!record) return
    const needed = new Set(records.filter(r => r.id !== id).flatMap(r => [...r.files, ...r.stale]))
    const mine = [...record.files, ...record.stale].filter(url => !needed.has(url))
    await Promise.all(mine.map(url => cache.delete(url)))
    await dropCopies(record.files.filter(url => !needed.has(url) && !record.app.includes(url)))
    await database('readwrite', s => s.delete(id))
  })
}
