import type { PyProxy } from 'pyodide/ffi'
import type { FrameMeta, FrameOutput, TrackingMethod } from '@/types/tracker'
import { getPyodide } from '../runtime'

interface PipelineModule extends PyProxy {
  reset: (method?: TrackingMethod) => void
  process_frame: (
    rgbaBytes: PyProxy,
    width: number,
    height: number,
    timestampMs: number,
    method: TrackingMethod,
    roi: PyProxy | undefined,
    poseLandmarks: PyProxy | undefined,
  ) => PyProxy
}

let cachedModule: PipelineModule | null = null

async function getPipelineModule(): Promise<PipelineModule> {
  if (cachedModule === null) {
    const pyodide = await getPyodide()
    cachedModule = pyodide.pyimport('pipeline') as PipelineModule
  }
  return cachedModule
}

export const pipelineHandler = {
  async reset(method?: TrackingMethod): Promise<void> {
    const mod = await getPipelineModule()
    mod.reset(method)
  },

  async processFrame(
    rgba: Uint8ClampedArray,
    meta: FrameMeta,
  ): Promise<FrameOutput> {
    const pyodide = await getPyodide()
    const mod = await getPipelineModule()

    const u8 = new Uint8Array(rgba.buffer, rgba.byteOffset, rgba.byteLength)
    const pyRgba = pyodide.toPy(u8) as PyProxy
    const pyRoi = meta.roi ? (pyodide.toPy(meta.roi) as PyProxy) : undefined
    const pyLandmarks = meta.poseLandmarks
      ? (pyodide.toPy(meta.poseLandmarks) as PyProxy)
      : undefined
    let pyResult: PyProxy | null = null

    try {
      pyResult = mod.process_frame(
        pyRgba,
        meta.width,
        meta.height,
        meta.timestampMs,
        meta.method,
        pyRoi,
        pyLandmarks,
      )
      const raw = pyResult.toJs({
        dict_converter: Object.fromEntries,
      }) as Partial<FrameOutput>

      return {
        status: raw.status ?? 'waiting',
        statusMessage: raw.statusMessage ?? '',
        bpm: typeof raw.bpm === 'number' ? raw.bpm : null,
        trackedPoints: raw.trackedPoints ?? [],
        trackedBox: raw.trackedBox ?? null,
        rawSignal: raw.rawSignal ?? [],
        filteredSignal: raw.filteredSignal ?? [],
        fps: typeof raw.fps === 'number' ? raw.fps : 0,
      }
    } finally {
      pyResult?.destroy()
      pyRgba.destroy()
      pyRoi?.destroy()
      pyLandmarks?.destroy()
    }
  },
}
