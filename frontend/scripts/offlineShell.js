// Writes offline-shell.json: the files that open the Quran and Downloads pages with no connection.
// A download stores them beside the surah (src/utils/offlineQuran.js). Nothing else reads the list.

// The pages' own chunks, and what they load only when needed.
const NEEDED = /\/src\/(views\/quran\/(QuranView|DownloadsView|DownloadControls)\.vue|utils\/offlineQuran\.js|i18n\/(ar|sw)\.json)$/
// Browsers with a service worker all take woff2; the other font formats are never asked for.
const SKIPPED = /\.(woff|ttf|eot)$|primeicons-[\w-]+\.svg$/
// From public/: the loading sign.
const PUBLIC = ['/logo-praying-navy.svg', '/logo-praying-marigold.svg']
const LIST = 'offline-shell.json'

export function offlineShell() {
  return {
    name: 'offline-shell',
    generateBundle(_, bundle) {
      const files = new Set()
      let bytes = 0
      const add = (name) => {
        const output = bundle[name]
        if (!output || files.has(`/${name}`) || SKIPPED.test(name)) return
        files.add(`/${name}`)
        bytes += Buffer.byteLength(output.type === 'chunk' ? output.code : output.source)
        if (output.type !== 'chunk') return
        const { importedCss = [], importedAssets = [] } = output.viteMetadata || {}
        for (const next of [...output.imports, ...importedCss, ...importedAssets]) add(next)
      }
      for (const output of Object.values(bundle)) {
        if (output.type === 'chunk' && (output.isEntry || NEEDED.test(output.facadeModuleId || ''))) add(output.fileName)
      }
      this.emitFile({ type: 'asset', fileName: LIST, source: JSON.stringify({ bytes, files: [...files, ...PUBLIC] }) })
    },
    // The dev server has no built files to list.
    configureServer(server) {
      server.middlewares.use(`/${LIST}`, (_req, res) => {
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ bytes: 0, files: [] }))
      })
    },
  }
}
