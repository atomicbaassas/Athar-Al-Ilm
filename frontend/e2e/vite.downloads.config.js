/**
 * The site with downloads switched on, and a stand-in server for it, for offlineDownload.spec.js only.
 * `npm run build` and the Dockerfile never read this file, and the switch is compiled into the built
 * files, so nothing a visitor does on the live site can turn it on.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { mergeConfig } from 'vite'
import base from '../vite.config.js'

const OUT = 'node_modules/.cache/downloads-site'
const file = (path) => fileURLToPath(new URL(path, import.meta.url))

// Just over half a second of silence, 8 kHz 8-bit mono.
function silence() {
  const size = 5000
  const wav = Buffer.alloc(44 + size, 128)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + size, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  return wav
}

// A surah of four ayat. Marked placeholder lines, never Quran text.
const chapter = (n, name, count) => ({
  chapter: n, name, englishname: name, arabicname: name,
  verses: Array.from({ length: count }, (_, i) => ({ verse: i + 1 })),
})
const info = {
  chapters: [chapter(1, 'Al-Faatiha', 2), chapter(112, 'Al-Ikhlaas', 4)],
  juzs: { references: [{ juz: 30, start: { chapter: 112, verse: 1 }, end: { chapter: 114, verse: 6 } }] },
  pages: { references: [{ page: 604, start: { chapter: 112, verse: 1 }, end: { chapter: 114, verse: 6 } }] },
}
const lines = (edition) => ({
  chapter: [1, 2, 3, 4].map((verse) => ({
    chapter: 112,
    verse,
    text: edition.startsWith('ara') ? `[نص تجريبي ${verse}]` : `[Placeholder translation ${verse}]`,
  })),
})
// A recording on another host: a downloaded surah must not need it.
const timing = {
  audio_file: {
    audio_url: 'https://recordings.invalid/112.mp3',
    timestamps: [1, 2, 3, 4].map((v) => ({ verse_key: `112:${v}`, timestamp_from: v * 1000, timestamp_to: v * 1000 + 900, segments: [] })),
  },
}

function answer(path) {
  if (path.startsWith('/__everyayah/')) return ['audio/wav', silence()]
  const json = (body) => ['application/json', Buffer.from(JSON.stringify(body))]
  if (path === '/athar/v1/quranapi/info') return json({ data: info })
  const edition = path.match(/^\/athar\/v1\/quranapi\/editions\/([\w-]+)\/112$/)
  if (edition) return json({ data: lines(edition[1]) })
  if (path === '/athar/v1/qurancom/chapter_recitations/7/112') return json({ data: timing })
  if (path.startsWith('/api/')) return json({})
  return null
}

const downloadsOn = {
  name: 'downloads-switched-on',
  load(id) {
    if (id.endsWith('/src/utils/offlineSwitch.js')) return 'export const OFFLINE_DOWNLOADS = true'
  },
  closeBundle() {
    const read = (path) => readFileSync(file(path), 'utf8')
    writeFileSync(file(`../${OUT}/sw.js`), read('./everyayahStandIn.js') + read('../public/sw.js'))
  },
  configurePreviewServer(server) {
    server.middlewares.use((req, res, next) => {
      // The test goes offline with a cookie: every request of its browser then fails.
      if (/(^|; )offline=1/.test(req.headers.cookie || '')) return req.socket.destroy()
      const found = answer(req.url.split('?')[0])
      if (!found) return next()
      res.writeHead(200, { 'Content-Type': found[0], 'Content-Length': found[1].length, 'Cache-Control': 'no-store' })
      res.end(req.method === 'HEAD' ? undefined : found[1])
    })
  },
}

export default mergeConfig(base, { build: { outDir: OUT }, plugins: [downloadsOn] })
