import { useCallback, useEffect, useState } from 'react'
import { distribute } from '../api/client.js'

const DEBOUNCE_MS = 300

/**
 * Sends the case to the engine whenever it changes, after a short pause in typing.
 * A newer request cancels the older one, so a slow answer can never overwrite a newer one.
 *
 * status: 'idle' (nothing to calculate) | 'loading' | 'success' | 'error'
 * While a new answer loads, the previous result stays in `data` so the screen does not flash.
 */
export function useDistribution(request) {
  const key = request ? JSON.stringify(request) : null
  const [attempt, setAttempt] = useState(0)
  // The last answer from the API, tagged with the request (key + attempt) it answers.
  const [settled, setSettled] = useState({ key: null, attempt: 0, data: null, error: null })

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const timer = setTimeout(() => {
      distribute(JSON.parse(key), controller.signal)
        .then((data) => setSettled({ key, attempt, data, error: null }))
        .catch((error) => {
          if (error.name === 'AbortError') return
          // An old result would no longer match the inputs, so it is dropped.
          setSettled({ key, attempt, data: null, error })
        })
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [key, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  if (!key) return { status: 'idle', data: null, error: null, retry }
  const current = settled.key === key && settled.attempt === attempt
  if (!current) return { status: 'loading', data: settled.data, error: null, retry }
  if (settled.error) return { status: 'error', data: null, error: settled.error, retry }
  return { status: 'success', data: settled.data, error: null, retry }
}
