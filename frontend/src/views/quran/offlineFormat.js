/** "12 MB" in the interface language. */
export const formatSize = (bytes, locale) => new Intl.NumberFormat(locale, {
  style: 'unit', unit: 'megabyte', maximumFractionDigits: 1,
}).format(bytes / 1_000_000)
