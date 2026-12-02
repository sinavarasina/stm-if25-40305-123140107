import * as Comlink from 'comlink'
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { LogLevel } from '@/types/log'
import { createPyodideClient } from '@/workers/pyodide'
import type { PyodideClient } from '@/workers/pyodide'

export type RuntimeStatus = 'loading' | 'ready' | 'error'

export interface UsePyodideRuntimeResult {
  clientRef: RefObject<PyodideClient | null>
  status: RuntimeStatus
  error: string
}

export function usePyodideRuntime(
  onLog: (level: LogLevel, source: string, message: string) => void,
): UsePyodideRuntimeResult {
  const clientRef = useRef<PyodideClient | null>(null)
  const onLogRef = useRef(onLog)
  const [status, setStatus] = useState<RuntimeStatus>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    onLogRef.current = onLog
  }, [onLog])

  useEffect(() => {
    const client = createPyodideClient()
    clientRef.current = client
    let active = true

    const logProxy = Comlink.proxy(
      (level: LogLevel, source: string, message: string) => {
        if (active) {
          onLogRef.current(level, source, message)
        }
      },
    )

    async function boot() {
      try {
        await client.api.init(logProxy)
        if (active) {
          setStatus('ready')
        }
      } catch (err: unknown) {
        if (active) {
          const msg = err instanceof Error ? err.message : String(err)
          setError(msg)
          setStatus('error')
          onLogRef.current('error', 'pyodide', msg)
        }
      }
    }

    void boot()

    return () => {
      active = false
      client.terminate()
      clientRef.current = null
    }
  }, [])

  return { clientRef, status, error }
}
