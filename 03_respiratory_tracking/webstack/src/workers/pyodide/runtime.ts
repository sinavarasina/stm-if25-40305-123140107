import * as Comlink from 'comlink'
import { loadPyodide, version } from 'pyodide'
import type { PyodideAPI } from 'pyodide'
import type { LogLevel } from '@/types/log'
import { mountPythonSources } from './mount'

export const PYODIDE_INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${version}/full/`
const REQUIRED_PACKAGES = ['numpy', 'scipy', 'opencv-python']

export type WorkerLogCallback = (
  level: LogLevel,
  source: string,
  message: string,
) => void

let pyodidePromise: Promise<PyodideAPI> | null = null
let logCallback: WorkerLogCallback | null = null

export function setWorkerLogger(cb: WorkerLogCallback | null): void {
  logCallback = cb
}

function emitLog(level: LogLevel, source: string, message: string): void {
  if (!message.trim()) return
  logCallback?.(level, source, message)
}

async function bootPyodide(): Promise<PyodideAPI> {
  emitLog('info', 'pyodide', `Loading Pyodide v${version}...`)
  const pyodide = await loadPyodide({
    indexURL: PYODIDE_INDEX_URL,
    stdout: (msg) => emitLog('info', 'python', msg),
    stderr: (msg) => emitLog('error', 'python', msg),
  })

  emitLog(
    'info',
    'pyodide',
    `Loading packages: ${REQUIRED_PACKAGES.join(', ')}...`,
  )
  await pyodide.loadPackage(REQUIRED_PACKAGES)

  pyodide.registerComlink(Comlink)
  emitLog('info', 'pyodide', 'Mounting Python modules to /app...')
  mountPythonSources(pyodide)
  emitLog('info', 'pyodide', 'Pyodide ready.')

  return pyodide
}

export function getPyodide(): Promise<PyodideAPI> {
  pyodidePromise ??= bootPyodide().catch((error: unknown) => {
    pyodidePromise = null
    emitLog(
      'error',
      'pyodide',
      error instanceof Error ? error.message : String(error),
    )
    throw error
  })

  return pyodidePromise
}
