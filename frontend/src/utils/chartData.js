import { dateLocale } from './datetime'
/**
 * Pure helpers for chart.js and percent bars. No chart.js import here, so the
 * mapping stays testable without a canvas.
 */

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

/**
 * Parse a "YYYY-MM-DD" key as local midnight. `new Date('2026-12-01')` is UTC
 * midnight, which renders as the previous day in every zone west of UTC.
 */
export function parseDayKey(value) {
  const m = DAY_KEY.exec(String(value ?? ''))
  if (!m) return null
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

export function dayLabel(value) {
  const d = parseDayKey(value)
  if (!d) return ''
  return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })
}

/** Map a backend `[{ date, count }]` series to chart.js data. */
export function seriesChartData(series = [], { label, color, type = 'bar' }) {
  const points = Array.isArray(series) ? series : []
  const data = points.map(p => Number(p.count) || 0)
  const dataset = type === 'line'
    ? {
        label,
        data,
        borderColor: color,
        backgroundColor: `${color}22`,
        fill: true,
        tension: 0.35,
        pointRadius: 0,
        pointHoverRadius: 4,
      }
    : {
        label,
        data,
        backgroundColor: color,
        borderRadius: 6,
        maxBarThickness: 28,
      }
  return { labels: points.map(p => dayLabel(p.date)), datasets: [dataset] }
}

export function hasSeriesValues(series = []) {
  return Array.isArray(series) && series.some(p => Number(p.count) > 0)
}

// Canvas cannot read CSS variables, so read the theme colour now. Undefined without a document.
function themeColor(name) {
  if (typeof document === 'undefined') return undefined
  return `rgb(${getComputedStyle(document.documentElement).getPropertyValue(name).trim()})`
}

export function chartOptions({ yBeginAtZero = true } = {}) {
  const tick = themeColor('--quiet')
  return {
    responsive: true,
    maintainAspectRatio: false,
    // A canvas is out of reach of the CSS that stops motion for people who asked for less.
    ...(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && { animation: false }),
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: themeColor('--band'),
        padding: 10,
        cornerRadius: 8,
        titleFont: { size: 12 },
        bodyFont: { size: 12 },
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { size: 11 }, color: tick } },
      y: {
        beginAtZero: yBeginAtZero,
        ticks: { precision: 0, font: { size: 11 }, color: tick },
        grid: { color: themeColor('--divider') },
      },
    },
  }
}

/** Share of `total` as a float percent. 0 when there is no total. */
export function percentOf(part, total) {
  const t = Number(total) || 0
  if (t <= 0) return 0
  return ((Number(part) || 0) / t) * 100
}

/**
 * CSS width for a fill bar. Any progress above zero keeps a visible sliver:
 * 1 of 300 would otherwise round to an invisible 0%.
 */
export function fillWidth(percent) {
  const v = Number(percent) || 0
  if (v <= 0) return '0%'
  return `max(0.5rem, ${Math.min(100, v)}%)`
}
