/**
 * Date/time display helpers. English pages follow the device locale (12h vs 24h,
 * DMY vs MDY); Arabic and Swahili pages use their own month names, with Western
 * digits. Always the device timezone. Do not hardcode en-GB / en-US.
 */
export function dateLocale() {
  const lang = typeof document === 'undefined' ? '' : document.documentElement.lang
  return { ar: 'ar-u-nu-latn', sw: 'sw' }[lang]
}

function toDate(value) {
  if (value instanceof Date) return value
  if (value == null || value === '') return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function withDefaults(defaults, options = {}) {
  const merged = { ...defaults, ...options }
  return Object.fromEntries(
    Object.entries(merged).filter(([, v]) => v !== undefined),
  )
}

/** Date only — e.g. "19 Nov 2026" or device-equivalent. */
export function formatDate(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleDateString(
    dateLocale(),
    withDefaults(
      { year: 'numeric', month: 'short', day: 'numeric' },
      options,
    ),
  )
}

/** Date + time — device hour cycle. */
export function formatDateTime(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleString(
    dateLocale(),
    withDefaults(
      {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      },
      options,
    ),
  )
}

/** Time only — device hour cycle. */
export function formatTime(value, options = {}) {
  const d = toDate(value)
  if (!d) return '—'
  return d.toLocaleTimeString(
    dateLocale(),
    withDefaults({ hour: 'numeric', minute: '2-digit' }, options),
  )
}

/** Compact chart / sparkline day label. */
export function formatChartDay(value) {
  const d = toDate(value)
  if (!d) return ''
  return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })
}

/**
 * Absolute instant in the viewer's local zone + locale
 * (weekday + long date + time + short zone name).
 */
export function formatEventLocal(value) {
  const d = toDate(value)
  if (!d) return ''
  return d.toLocaleString(dateLocale(), {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
}
