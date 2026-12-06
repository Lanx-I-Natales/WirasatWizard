/**
 * Colours for the charts. The six series colours were checked with a palette validator
 * (lightness, chroma, colour-blind separation, normal-vision separation, 3:1 contrast
 * on white), all passing. Change them only together, and re-check.
 */
export const SERIES = ['#0095a8', '#b97c12', '#3a62c9', '#c74a7c', '#7a52cf', '#3d9440']

// From the 7th heir group on (rare), parts share one neutral colour; each card still names them.
export const SERIES_OTHER = '#9aa3a6'

export const seriesColor = (index) => SERIES[index] ?? SERIES_OTHER

// Estate breakdown: deductions in neutral steps, the heirs' part in the brand colour.
export const ESTATE_COLORS = {
  funeral: '#8a969a',
  debts: '#b7c0c3',
  will: '#c9a56b',
  heirs: '#0f3d3a',
}

// The same breakdown drawn on ink (the results summary card): lighter steps, heirs in brass.
export const ESTATE_COLORS_INK = {
  funeral: '#6f8183',
  debts: '#a9b6b6',
  will: '#a8834a',
  heirs: '#e0c48f',
}

export const UNALLOCATED_COLOR = '#d6dcd8'
