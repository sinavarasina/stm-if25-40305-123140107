import { useCallback, useEffect, useState } from 'react'
import type { LogLevel } from '@/types/log'
import type {
  FrameOutput,
  NormalizedRect,
  TrackingMethod,
} from '@/types/tracker'
import { useCamera } from './useCamera'
import { useFrameLoop } from './useFrameLoop'
import { usePoseLandmarker } from './usePoseLandmarker'
import { usePyodideRuntime } from './usePyodideRuntime'

const INITIAL_OUTPUT: FrameOutput = {
  status: 'waiting',
  statusMessage: 'Menunggu kamera dimulai.',
  bpm: null,
  trackedPoints: [],
  trackedBox: null,
  rawSignal: [],
  filteredSignal: [],
  fps: 0,
}

export function useTrackingSession(
  addLog: (level: LogLevel, source: string, message: string) => void,
) {
  const [method, setMethod] = useState<TrackingMethod>('pose')
  const [roi, setRoi] = useState<NormalizedRect | null>(null)
  const [output, setOutput] = useState<FrameOutput>(INITIAL_OUTPUT)
  const [loopError, setLoopError] = useState('')

  const runtime = usePyodideRuntime(addLog)
  const camera = useCamera()
  const pose = usePoseLandmarker(method === 'pose' && camera.active)

  useEffect(() => {
    if (camera.error) addLog('error', 'camera', camera.error)
  }, [camera.error, addLog])

  useEffect(() => {
    if (pose.error) addLog('error', 'pose', pose.error)
  }, [pose.error, addLog])

  const handleLoopError = useCallback(
    (msg: string) => {
      setLoopError(msg)
      addLog('error', 'pipeline', msg)
    },
    [addLog],
  )

  useFrameLoop({
    enabled: camera.active && runtime.status === 'ready',
    videoRef: camera.videoRef,
    clientRef: runtime.clientRef,
    landmarkerRef: pose.landmarkerRef,
    method,
    roi,
    onOutput: setOutput,
    onError: handleLoopError,
  })

  const start = useCallback(() => {
    setLoopError('')
    addLog('info', 'camera', 'Requesting camera access...')
    void camera.start().then((started) => {
      if (started) {
        addLog('info', 'camera', 'Camera started.')
        void runtime.clientRef.current?.api.reset(method)
      }
    })
  }, [addLog, camera, method, runtime.clientRef])

  const stop = useCallback(() => {
    camera.stop()
    setOutput(INITIAL_OUTPUT)
    addLog('info', 'camera', 'Camera stopped.')
  }, [addLog, camera])

  const changeMethod = useCallback(
    (next: TrackingMethod) => {
      setMethod(next)
      setLoopError('')
      void runtime.clientRef.current?.api.reset(next)
      setOutput(INITIAL_OUTPUT)
      addLog('info', 'app', `Switched method to: ${next}`)
    },
    [addLog, runtime.clientRef],
  )

  const reset = useCallback(() => {
    setLoopError('')
    void runtime.clientRef.current?.api.reset(method)
    setOutput(INITIAL_OUTPUT)
    addLog('info', 'app', 'Session reset.')
  }, [addLog, method, runtime.clientRef])

  const selectRoi = useCallback(
    (nextRoi: NormalizedRect) => {
      setRoi(nextRoi)
      void runtime.clientRef.current?.api.reset('classic')
      addLog('info', 'app', 'ROI selected.')
    },
    [addLog, runtime.clientRef],
  )

  const clearRoi = useCallback(() => setRoi(null), [])

  return {
    method,
    roi,
    output,
    runtimeStatus: runtime.status,
    runtimeError: runtime.error,
    cameraActive: camera.active,
    videoRef: camera.videoRef,
    activeError: camera.error || pose.error || loopError,
    start,
    stop,
    reset,
    changeMethod,
    selectRoi,
    clearRoi,
  }
}
