import { useCallback, useEffect, useState } from 'react'
import { CameraStage } from '@/components/camera/CameraStage'
import { SignalChart } from '@/components/chart/SignalChart'
import { LogConsole } from '@/components/console/LogConsole'
import { ControlBar } from '@/components/controls/ControlBar'
import { Header } from '@/components/layout/Header'
import { MetricsPanel } from '@/components/metrics/MetricsPanel'
import {
  useCamera,
  useFrameLoop,
  useLogs,
  usePoseLandmarker,
  usePyodideRuntime,
  useTheme,
} from '@/hooks'
import type {
  FrameOutput,
  NormalizedRect,
  TrackingMethod,
} from '@/types/tracker'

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

export function App() {
  const [method, setMethod] = useState<TrackingMethod>('pose')
  const [roi, setRoi] = useState<NormalizedRect | null>(null)
  const [output, setOutput] = useState<FrameOutput>(INITIAL_OUTPUT)
  const [loopError, setLoopError] = useState('')

  const { theme, toggleTheme } = useTheme()
  const { logs, addLog, clearLogs } = useLogs()
  const runtime = usePyodideRuntime(addLog)
  const camera = useCamera()
  const pose = usePoseLandmarker(method === 'pose' && camera.active)

  useEffect(() => {
    if (camera.error) {
      addLog('error', 'camera', camera.error)
    }
  }, [camera.error, addLog])

  useEffect(() => {
    if (pose.error) {
      addLog('error', 'pose', pose.error)
    }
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

  const handleStart = useCallback(() => {
    setLoopError('')
    addLog('info', 'camera', 'Requesting camera access...')
    void camera.start().then((started) => {
      if (started) {
        addLog('info', 'camera', 'Camera started.')
        void runtime.clientRef.current?.api.reset(method)
      }
    })
  }, [addLog, camera, method, runtime.clientRef])

  const handleStop = useCallback(() => {
    camera.stop()
    setOutput(INITIAL_OUTPUT)
    addLog('info', 'camera', 'Camera stopped.')
  }, [addLog, camera])

  const handleMethodChange = useCallback(
    (next: TrackingMethod) => {
      setMethod(next)
      setLoopError('')
      void runtime.clientRef.current?.api.reset(next)
      setOutput(INITIAL_OUTPUT)
      addLog('info', 'app', `Switched method to: ${next}`)
    },
    [addLog, runtime.clientRef],
  )

  const handleReset = useCallback(() => {
    setLoopError('')
    void runtime.clientRef.current?.api.reset(method)
    setOutput(INITIAL_OUTPUT)
    addLog('info', 'app', 'Session reset.')
  }, [addLog, method, runtime.clientRef])

  const handleSelectRoi = useCallback(
    (nextRoi: NormalizedRect) => {
      setRoi(nextRoi)
      void runtime.clientRef.current?.api.reset('classic')
      addLog('info', 'app', 'ROI selected.')
    },
    [addLog, runtime.clientRef],
  )

  const activeError = camera.error || pose.error || loopError

  return (
    <div className="app-shell">
      <Header
        runtimeStatus={runtime.status}
        runtimeError={runtime.error}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="app-main">
        <ControlBar
          method={method}
          ready={runtime.status === 'ready'}
          cameraActive={camera.active}
          canClearRoi={method === 'classic' && roi !== null}
          onMethodChange={handleMethodChange}
          onStart={handleStart}
          onStop={handleStop}
          onReset={handleReset}
          onClearRoi={() => setRoi(null)}
        />

        {activeError && (
          <p className="error-banner" role="alert">
            {activeError}
          </p>
        )}

        <section className="workspace-grid" aria-label="Area Kamera dan Hasil">
          <CameraStage
            videoRef={camera.videoRef}
            cameraActive={camera.active}
            method={method}
            trackedBox={output.trackedBox}
            trackedPoints={output.trackedPoints}
            onSelectRoi={handleSelectRoi}
          />

          <MetricsPanel
            bpm={output.bpm}
            status={output.status}
            statusMessage={output.statusMessage}
            fps={output.fps}
          />
        </section>

        <SignalChart
          rawSignal={output.rawSignal}
          filteredSignal={output.filteredSignal}
        />

        <LogConsole logs={logs} onClear={clearLogs} />
      </main>
    </div>
  )
}

export default App
