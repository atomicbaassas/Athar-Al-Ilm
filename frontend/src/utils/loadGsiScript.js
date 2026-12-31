/**
 * Loads the Google Identity Services (GIS) client script once and keeps it
 * ready so the sign-in button renders without waiting on the network — this
 * removes the flash of an empty button when the component mounts.
 */
export const GSI_SRC = 'https://accounts.google.com/gsi/client'

let promised = null

/** `language` is the button's language; without it Google goes by the visitor's country. */
export function loadGsiScript(language = 'en') {
  if (promised) return promised
  if (window.google?.accounts?.id) {
    promised = Promise.resolve()
    return promised
  }
  promised = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${GSI_SRC}?hl=${language}`
    script.async = true
    script.defer = true
    script.dataset.gsi = '1'
    document.head.appendChild(script)
    script.addEventListener('load', () => resolve(), { once: true })
    script.addEventListener('error', () => reject(new Error('gsi')), { once: true })
  })
  return promised
}
