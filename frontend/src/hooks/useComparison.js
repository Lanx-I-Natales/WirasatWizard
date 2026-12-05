import { useCallback, useRef, useState } from 'react'
import { distribute } from '../api/client.js'

/**
 * A saved result to compare the current one against.
 * baseline: { label, request, data } | null
 */
export function useComparison() {
  const [baseline, setBaseline] = useState(null)
  const [status, setStatus] = useState({ loading: false, error: null })
  const controllerRef = useRef(null)

  /** Keep the current result as the baseline. */
  const save = useCallback((request, data) => {
    const time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    setBaseline({ label: `Saved at ${time}`, request, data })
    setStatus({ loading: false, error: null })
  }, [])

  /** Calculate the same family under another rule set and keep it as the baseline. */
  const compareMode = useCallback(async (request, mode, label) => {
    controllerRef.current?.abort()
    const controller = new AbortController()
    controllerRef.current = controller
    setStatus({ loading: true, error: null })
    const otherRequest = { ...request, mode }
    try {
      const data = await distribute(otherRequest, controller.signal)
      setBaseline({ label, request: otherRequest, data })
      setStatus({ loading: false, error: null })
    } catch (error) {
      if (error.name === 'AbortError') return
      setStatus({ loading: false, error: `${label}: ${error.message}` })
    }
  }, [])

  const clear = useCallback(() => {
    controllerRef.current?.abort()
    setBaseline(null)
    setStatus({ loading: false, error: null })
  }, [])

  return { baseline, loading: status.loading, error: status.error, save, compareMode, clear }
}
