import { useCallback, useEffect, useState } from 'react'
import { getHealth, getMeta } from '../api/client.js'

/**
 * Loads what the app needs at startup: the API version and the catalog of heirs and modes.
 *
 * status: 'loading' | 'ready' | 'error'
 * retry(): try again, for example after starting the backend.
 */
export function useBackend() {
  const [state, setState] = useState({ status: 'loading', meta: null, version: null, error: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    Promise.all([getHealth(controller.signal), getMeta(controller.signal)])
      .then(([health, meta]) => {
        setState({ status: 'ready', meta, version: health.version, error: null })
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setState({ status: 'error', meta: null, version: null, error })
      })

    return () => controller.abort()   // stop a slow request if the component goes away
  }, [attempt])

  const retry = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading', error: null }))
    setAttempt((n) => n + 1)
  }, [])

  return { ...state, retry }
}
