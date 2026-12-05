/**
 * The only module that talks to the backend.
 *
 * Every function returns the API's JSON exactly as sent, or throws an ApiError
 * with a message that is safe to show the user. UI components never call fetch().
 */

const BASE_URL = '/api'

export class ApiError extends Error {
  /**
   * @param {string} message  human-readable, safe to display
   * @param {{type: 'input'|'engine'|'network'|'http', status?: number}} details
   */
  constructor(message, { type, status } = {}) {
    super(message)
    this.name = 'ApiError'
    this.type = type
    this.status = status
  }
}

async function request(path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err   // the caller cancelled; not an error to show
    throw new ApiError(
      'The calculation engine is not reachable. Make sure the backend server is running.',
      { type: 'network' },
    )
  }

  let data = null
  try {
    data = await response.json()
  } catch {
    // An empty or non-JSON body is handled below.
  }

  if (!response.ok) {
    const apiError = data?.error
    throw new ApiError(apiError?.message ?? `The server answered with an error (${response.status}).`, {
      type: apiError?.type ?? 'http',
      status: response.status,
    })
  }
  return data
}

/** @returns {Promise<{status: string, version: string}>} */
export function getHealth(signal) {
  return request('/health', { signal })
}

/** Heir types, groups, rule modes and the disclaimer. */
export function getMeta(signal) {
  return request('/meta', { signal })
}

/** Calculate one case. See api/schemas.py (CaseIn / DistributionOut) for the exact shapes. */
export function distribute(caseInput, signal) {
  return request('/distribute', { method: 'POST', body: caseInput, signal })
}
