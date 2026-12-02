import * as Comlink from 'comlink'
import { version } from 'pyodide'
import { pipelineHandler } from './handlers/pipeline'
import { getPyodide, setWorkerLogger } from './runtime'
import type { WorkerLogCallback } from './runtime'

const api = {
  version,
  async init(onLog?: WorkerLogCallback): Promise<void> {
    if (onLog) {
      setWorkerLogger(onLog)
    }
    await getPyodide()
  },
  reset: pipelineHandler.reset,
  processFrame: pipelineHandler.processFrame,
}

export type PyodideWorkerApi = typeof api

Comlink.expose(api)
