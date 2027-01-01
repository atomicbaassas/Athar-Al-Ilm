// Fails the build when the main script grows past the limit (gzip bytes). Run after `npm run build`.
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const LIMIT = 135_000
const dist = new URL('../dist/', import.meta.url)

const src = readFileSync(new URL('index.html', dist), 'utf8').match(/src="(\/assets\/app-[^"]+\.js)"/)?.[1]
if (!src) {
  console.error('No /assets/app-*.js script in dist/index.html')
  process.exit(1)
}

const size = gzipSync(readFileSync(new URL(`.${src}`, dist))).length
console.log(`${src}: ${size} gzip bytes (limit ${LIMIT})`)
if (size > LIMIT) process.exit(1)
