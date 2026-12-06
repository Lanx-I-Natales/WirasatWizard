import { useEffect, useState } from 'react'
import { distribute } from '../api/client.js'
import { exampleRequest } from './useCaseState.js'

/**
 * The engine's answer for the sample family, for the hero. A real API call, made once.
 * Returns { status: 'loading' | 'ready' | 'error', data }.
 */
export function useSample(meta) {
  const [result, setResult] = useState({ forMeta: null, data: null, error: null })

  useEffect(() => {
    if (!meta) return undefined
    const controller = new AbortController()
    distribute(exampleRequest(meta), controller.signal)
      .then((data) => setResult({ forMeta: meta, data, error: null }))
      .catch((error) => {
        if (error.name !== 'AbortError') setResult({ forMeta: meta, data: null, error })
      })
    return () => controller.abort()
  }, [meta])

  if (!meta || result.forMeta !== meta) return { status: 'loading', data: null }
  return result.error ? { status: 'error', data: null } : { status: 'ready', data: result.data }
}
