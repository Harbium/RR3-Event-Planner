// Shared look and helpers for the report charts.

// Series colours are var(--rpt-1) to var(--rpt-8), with the defaults below as the fallback. Nothing defines those
// variables yet, so the defaults apply (colour-blind friendly, and the first matches --primary).
// To restyle the charts, define --rpt-1 to --rpt-8 in styles/tokens.css. No chart code has to change.
const DEFAULTS = ['#2563eb', '#d97706', '#15803d', '#7c3aed', '#be185d', '#0f766e', '#64748b', '#a16207']
export const color = (i) => `var(--rpt-${(i % 8) + 1}, ${DEFAULTS[i % 8]})`

export const axisTick = { fill: 'var(--muted-foreground, #475569)', fontSize: 12 }
export const gridStroke = 'var(--border, #cbd5e1)'
export const tooltipStyle = {
  contentStyle: {
    background: 'var(--popover, #fff)',
    color: 'var(--popover-foreground, #0f172a)',
    border: '1px solid var(--border, #cbd5e1)',
    borderRadius: 8,
  },
}

// 'YYYY-MM-DD' (first of a month) -> 'Dec 21'
export const monthLabel = (d) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })

// A week or month from the reports API: '2026-11-09' -> 'w/c 9 Nov' (week) or 'Nov 26' (month)
export const periodLabel = (period, by) =>
  by === 'week'
    ? `w/c ${new Date(`${period}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}`
    : monthLabel(period)

// part of whole as a percentage with one decimal place, or '-' if there is nothing to divide by
export const percentText = (part, whole) => (whole > 0 ? `${Math.round((1000 * part) / whole) / 10}%` : '-')
