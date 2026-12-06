import { useMemo, useReducer } from 'react'
import { parseAmount } from '../utils/format.js'

// The engine applies MFLO 1961 s.4 (children who died first) only in this mode.
export const PREDECEASED_MODE = 'pakistan'

const MONEY_FIELDS = ['estate', 'funeral', 'debts', 'will', 'willToHeir']
const API_FIELD = { willToHeir: 'will_to_heir' }

const blank = (mode) => ({
  mode,
  money: { estate: '', funeral: '', debts: '', will: '', willToHeir: '' },
  heirs: {},
  predeceased: [],
  spouseTakesRemainder: false,
})

// A typical family, so a first-time visitor can see a full result in one click.
const EXAMPLE = {
  money: { estate: '1,200,000', funeral: '50,000', debts: '150,000', will: '', willToHeir: '' },
  heirs: { wife: 1, son: 2, daughter: 1, father: 1, mother: 1 },
}

let nextId = 1

function reducer(state, action) {
  switch (action.type) {
    case 'mode':
      return { ...state, mode: action.mode }
    case 'money':
      return { ...state, money: { ...state.money, [action.field]: action.value } }
    case 'heir':
      return { ...state, heirs: { ...state.heirs, [action.key]: action.count } }
    case 'spouse': {
      // One control for husband / wife makes "both at once" impossible to enter.
      const heirs = { ...state.heirs, husband: 0, wife: 0 }
      if (action.kind === 'husband') heirs.husband = 1
      if (action.kind === 'wife') heirs.wife = Math.max(1, state.heirs.wife ?? 0)
      return { ...state, heirs }
    }
    case 'spouseRemainder':
      return { ...state, spouseTakesRemainder: action.value }
    case 'addPredeceased':
      return {
        ...state,
        predeceased: [...state.predeceased, { id: nextId++, gender: 'son', name: '', sons: 0, daughters: 0 }],
      }
    case 'updatePredeceased':
      return {
        ...state,
        predeceased: state.predeceased.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)),
      }
    case 'removePredeceased':
      return { ...state, predeceased: state.predeceased.filter((p) => p.id !== action.id) }
    case 'example':
      return { ...blank(state.mode), money: { ...EXAMPLE.money }, heirs: { ...EXAMPLE.heirs } }
    case 'clear':
      return blank(state.mode)
    default:
      throw new Error(`Unknown action: ${action.type}`)
  }
}

/**
 * Turns the form state into an API request, or explains why it is not ready yet.
 * Nothing here calculates a share; it only checks and reshapes the input.
 */
export function buildRequest(state, meta) {
  const errors = {}
  const amounts = {}
  for (const field of MONEY_FIELDS) {
    const { value, error } = parseAmount(state.money[field])
    if (error) errors[field] = error
    else amounts[API_FIELD[field] ?? field] = value
  }

  const hidden = new Set(meta.heir_types.filter((h) => h.hidden_in_modes.includes(state.mode)).map((h) => h.key))
  const heirs = {}
  const ignoredHeirs = []
  for (const [key, count] of Object.entries(state.heirs)) {
    if (!count) continue
    if (hidden.has(key)) ignoredHeirs.push(key)   // kept in the form, left out of this mode's request
    else heirs[key] = count
  }

  const predeceasedOn = state.mode === PREDECEASED_MODE
  const predeceased = predeceasedOn
    ? state.predeceased
        .filter((p) => p.sons + p.daughters > 0)   // rows without children are flagged in the form
        .map(({ gender, name, sons, daughters }) => ({ gender, name: name.trim(), sons, daughters }))
    : []

  const heirKeys = Object.keys(heirs)
  const hasHeirs = heirKeys.length > 0 || predeceased.length > 0
  const onlySpouse = hasHeirs && predeceased.length === 0 && heirKeys.every((k) => k === 'husband' || k === 'wife')
  const ready = hasHeirs && Object.keys(errors).length === 0

  return {
    request: ready
      ? { ...amounts, heirs, mode: state.mode, predeceased, spouse_takes_remainder: state.spouseTakesRemainder }
      : null,
    errors,
    hasHeirs,
    hasEstate: !errors.estate && amounts.estate !== '0',
    onlySpouse,
    ignoredHeirs,
    ignoredPredeceased: predeceasedOn ? 0 : state.predeceased.length,
  }
}

/** The sample family as an API request: used by the hero's live demonstration. */
export function exampleRequest(meta) {
  const state = { ...blank(meta.default_mode), money: { ...EXAMPLE.money }, heirs: { ...EXAMPLE.heirs } }
  return buildRequest(state, meta).request
}

// Other parts of the page (hero, footer) ask the calculator to load the sample family with this event.
export const LOAD_EXAMPLE_EVENT = 'wirasatwizard:load-example'
export function requestExample() {
  window.dispatchEvent(new Event(LOAD_EXAMPLE_EVENT))
  document.getElementById('calculator-panels')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

/** Form state for one case. Returns [state, dispatch, view], where view = buildRequest(state). */
export function useCaseState(meta) {
  const [state, dispatch] = useReducer(reducer, meta.default_mode, blank)
  const view = useMemo(() => buildRequest(state, meta), [state, meta])
  return [state, dispatch, view]
}
