/**
 * Text helpers for money. They work on strings so amounts are never passed through
 * floating point: what the API sends is exactly what the user sees.
 */

/** "1234567" -> "1,234,567" */
export function groupDigits(digits) {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
}

/** API amount ("1234567.50") -> "Rs 1,234,567.50" */
export function formatRupees(amount) {
  const [whole, paisa = ''] = String(amount).split('.')
  return `Rs ${groupDigits(whole)}.${(paisa + '00').slice(0, 2)}`
}

/** "1234.50" -> 123450n (whole paisa), exact, for comparing two API amounts. */
export function toPaisa(amount) {
  const [whole, paisa = ''] = String(amount).split('.')
  return BigInt(whole) * 100n + BigInt((paisa + '00').slice(0, 2))
}

/** 12500n -> "+ Rs 125.00", -12500n -> "− Rs 125.00" */
export function formatPaisaChange(paisa) {
  const sign = paisa < 0n ? '−' : '+'
  const abs = paisa < 0n ? -paisa : paisa
  const whole = (abs / 100n).toString()
  const rest = (abs % 100n).toString().padStart(2, '0')
  return `${sign} Rs ${groupDigits(whole)}.${rest}`
}

/**
 * Reads what the user typed in a money field.
 * Returns { value } with a plain number string for the API ("0" when empty),
 * or { error } with a message to show under the field.
 */
export function parseAmount(text) {
  const cleaned = text.replace(/[,\s]/g, '')
  if (cleaned === '') return { value: '0' }
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) {
    return { error: 'Enter an amount in rupees, for example 1,500,000 or 2500.50' }
  }
  if (cleaned.split('.')[0].length > 15) return { error: 'That amount is too large.' }
  return { value: cleaned }
}

/** Tidies a valid typed amount for display: "1500000" -> "1,500,000". Leaves invalid text alone. */
export function tidyAmount(text) {
  const { value, error } = parseAmount(text)
  if (error || text.trim() === '') return text
  const [whole, paisa] = value.split('.')
  return paisa ? `${groupDigits(whole)}.${paisa}` : groupDigits(whole)
}
