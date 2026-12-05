import { formatRupees } from './format.js'

/**
 * Describes the inputs of a case in plain words, from the exact request sent to the API.
 * Used by the downloadable report and the printed page, so both always match what was calculated.
 */
export function describeCase(request, meta) {
  const labelOf = (key) => meta.heir_types.find((h) => h.key === key)?.label ?? key
  const modeLabel = meta.modes.find((m) => m.key === request.mode)?.label ?? request.mode

  const money = [
    ['Estate', request.estate],
    ['Funeral costs', request.funeral],
    ['Debts', request.debts],
    ['Will to non-heirs', request.will],
    ['Bequest to an heir', request.will_to_heir],
  ].map(([label, value]) => ({ label, value: formatRupees(value) }))

  const family = Object.entries(request.heirs).map(([key, count]) => ({ label: labelOf(key), value: String(count) }))

  const predeceased = request.predeceased.map((p, i) => ({
    label: p.name || `${p.gender === 'son' ? 'Son' : 'Daughter'} ${i + 1}`,
    value: `${p.gender}, died first; left ${p.sons} son(s) and ${p.daughters} daughter(s)`,
  }))

  return { modeLabel, money, family, predeceased }
}

/** The text file a user downloads: case details, then the engine's own report, then the notice. */
export function buildReportText({ request, data, meta, version }) {
  const { modeLabel, money, family, predeceased } = describeCase(request, meta)
  const line = (label, value) => `  ${`${label}:`.padEnd(22)} ${value}`
  const now = new Date()

  const parts = [
    'WIRASATWIZARD: INHERITANCE DISTRIBUTION REPORT',
    `Generated: ${now.toLocaleString()}${version ? `   |   Engine v${version}` : ''}`,
    '',
    'CASE DETAILS',
    line('Rules', modeLabel),
    ...money.map((m) => line(m.label, m.value)),
    '',
    'SURVIVING FAMILY',
    ...family.map((f) => line(f.label, f.value)),
  ]
  if (predeceased.length > 0) {
    parts.push('', 'CHILDREN WHO DIED FIRST (MFLO 1961 s.4)', ...predeceased.map((p) => line(p.label, p.value)))
  }
  if (request.spouse_takes_remainder) parts.push('', 'Option: remainder returned to the spouse if no other heir.')

  parts.push('', 'RESULT (as calculated by the engine)', '', data.report, '', 'IMPORTANT', meta.disclaimer, '')
  return parts.join('\n')
}

/** Saves text as a file through the browser's normal download. */
export function downloadText(filename, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
