import { CameraStage } from '@/components/camera/CameraStage'
import { SignalChart } from '@/components/chart/SignalChart'
import { LogConsole } from '@/components/console/LogConsole'
import { ControlBar } from '@/components/controls/ControlBar'
import { Header } from '@/components/layout/Header'
import { MetricsPanel } from '@/components/metrics/MetricsPanel'
import { useLogs, useTheme, useTrackingSession } from '@/hooks'

export function App() {
  const { theme, toggleTheme } = useTheme()
  const { logs, addLog, clearLogs } = useLogs()
  const session = useTrackingSession(addLog)

  return (
    <div className="app-shell">
      <Header
        runtimeStatus={session.runtimeStatus}
        runtimeError={session.runtimeError}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main className="app-main">
        <ControlBar
          method={session.method}
          ready={session.runtimeStatus === 'ready'}
          cameraActive={session.cameraActive}
          canClearRoi={session.method === 'classic' && session.roi !== null}
          onMethodChange={session.changeMethod}
          onStart={session.start}
          onStop={session.stop}
          onReset={session.reset}
          onClearRoi={session.clearRoi}
        />

        {session.activeError && (
          <p className="error-banner" role="alert">
            {session.activeError}
          </p>
        )}

        <section className="workspace-grid" aria-label="Area Kamera dan Hasil">
          <CameraStage
            videoRef={session.videoRef}
            cameraActive={session.cameraActive}
            method={session.method}
            trackedBox={session.output.trackedBox}
            trackedPoints={session.output.trackedPoints}
            onSelectRoi={session.selectRoi}
          />

          <MetricsPanel
            bpm={session.output.bpm}
            status={session.output.status}
            statusMessage={session.output.statusMessage}
            fps={session.output.fps}
          />
        </section>

        <SignalChart
          rawSignal={session.output.rawSignal}
          filteredSignal={session.output.filteredSignal}
        />

        <LogConsole logs={logs} onClear={clearLogs} />
      </main>
    </div>
  )
}

export default App
