import { useEffect, useState } from 'react'
import { createPyodideClient } from '@/workers/pyodide'

export function App() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [message, setMessage] = useState<string>('')

  useEffect(() => {
    const client = createPyodideClient()
    let active = true

    async function boot() {
      try {
        await client.api.init()
        const greeting = await client.api.greet('Respiratory Tracking')
        if (active) {
          setMessage(greeting)
          setStatus('ready')
        }
      } catch (error: unknown) {
        if (active) {
          setMessage(error instanceof Error ? error.message : String(error))
          setStatus('error')
        }
      }
    }

    void boot()

    return () => {
      active = false
      client.terminate()
    }
  }, [])

  return (
    <main>
      <h1>Respiratory Tracking</h1>
      <p>React + TypeScript + Pyodide workspace ready.</p>

      <section className="status-card">
        <strong>Pyodide Worker:</strong>{' '}
        {status === 'loading' && 'Loading Pyodide runtime...'}
        {status === 'ready' && <code>{message}</code>}
        {status === 'error' && <code>Error: {message}</code>}
      </section>
    </main>
  )
}

export default App
