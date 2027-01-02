import { describe, it, expect, vi } from 'vitest'
import {
  parseDayKey, dayLabel, seriesChartData, hasSeriesValues,
  chartOptions, percentOf, fillWidth,
} from './chartData'

describe('parseDayKey', () => {
  it('reads a YYYY-MM-DD key as local midnight, not UTC', () => {
    const d = parseDayKey('2026-12-01')
    expect(d.getFullYear()).toBe(2026)
    expect(d.getMonth()).toBe(11)
    expect(d.getDate()).toBe(1)
    expect(d.getHours()).toBe(0)
  })

  it('rejects anything that is not a day key', () => {
    expect(parseDayKey('')).toBeNull()
    expect(parseDayKey(null)).toBeNull()
    expect(parseDayKey('2026-12-01T10:00:00Z')).toBeNull()
  })
})

describe('seriesChartData', () => {
  const series = [
    { date: '2026-12-01', count: 0 },
    { date: '2026-12-02', count: 4 },
    { date: '2026-12-03', count: 'x' },
  ]

  it('maps backend {date, count} rows to aligned labels and data', () => {
    const data = seriesChartData(series, { label: 'Readers', color: '#0B3D2E' })
    expect(data.labels).toHaveLength(3)
    expect(data.labels[1]).toBe(dayLabel('2026-12-02'))
    expect(data.datasets[0].data).toEqual([0, 4, 0])
    expect(data.datasets[0].backgroundColor).toBe('#0B3D2E')
  })

  it('builds a filled line dataset for the line type', () => {
    const data = seriesChartData(series, { label: 'Signups', color: '#0B3D2E', type: 'line' })
    expect(data.datasets[0].fill).toBe(true)
    expect(data.datasets[0].borderColor).toBe('#0B3D2E')
    expect(data.datasets[0].data).toEqual([0, 4, 0])
  })

  it('tolerates a missing series', () => {
    expect(seriesChartData(undefined, { label: 'x', color: '#000' }).datasets[0].data).toEqual([])
  })
})

describe('hasSeriesValues', () => {
  it('is false for an all-zero series so the view can show an empty state', () => {
    expect(hasSeriesValues([{ date: '2026-12-01', count: 0 }])).toBe(false)
    expect(hasSeriesValues([])).toBe(false)
    expect(hasSeriesValues(null)).toBe(false)
  })

  it('is true once any day has a count', () => {
    expect(hasSeriesValues([{ date: '2026-12-01', count: 0 }, { date: '2026-12-02', count: 1 }])).toBe(true)
  })
})

describe('chartOptions', () => {
  it('is responsive and fills its parent instead of keeping an aspect ratio', () => {
    const o = chartOptions()
    expect(o.responsive).toBe(true)
    expect(o.maintainAspectRatio).toBe(false)
    expect(o.scales.y.beginAtZero).toBe(true)
  })

  it('returns a fresh object per call', () => {
    expect(chartOptions()).not.toBe(chartOptions())
  })

  it('takes its colours from the theme variables, and does without them when there is no page', () => {
    expect(chartOptions().scales.y.grid.color).toBeUndefined()
    const vars = { '--quiet': ' 1 2 3', '--divider': ' 4 5 6', '--band': ' 7 8 9' }
    vi.stubGlobal('document', { documentElement: {} })
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: (name) => vars[name] }))
    const o = chartOptions()
    vi.unstubAllGlobals()
    expect(o.scales.x.ticks.color).toBe('rgb(1 2 3)')
    expect(o.scales.y.ticks.color).toBe('rgb(1 2 3)')
    expect(o.scales.y.grid.color).toBe('rgb(4 5 6)')
    expect(o.plugins.tooltip.backgroundColor).toBe('rgb(7 8 9)')
  })
})

describe('percentOf and fillWidth', () => {
  it('keeps a tiny non-zero share visible instead of rounding to nothing', () => {
    const pct = percentOf(1, 300)
    expect(pct).toBeGreaterThan(0)
    expect(fillWidth(pct)).toMatch(/^max\(0\.5rem, 0\.33/)
  })

  it('returns 0 when there is no total', () => {
    expect(percentOf(3, 0)).toBe(0)
    expect(fillWidth(0)).toBe('0%')
  })

  it('caps the width at 100%', () => {
    expect(fillWidth(140)).toBe('max(0.5rem, 100%)')
  })
})
