import type { PipelineStatus } from '@/types/tracker'
import { BpmReadout } from './BpmReadout'
import { GuideBox } from './GuideBox'

interface MetricsPanelProps {
  bpm: number | null
  status: PipelineStatus
  statusMessage: string
  fps: number
}

export function MetricsPanel({
  bpm,
  status,
  statusMessage,
  fps,
}: MetricsPanelProps) {
  return (
    <aside className="metrics-panel">
      <BpmReadout
        bpm={bpm}
        status={status}
        statusMessage={statusMessage}
        fps={fps}
      />
      <GuideBox />
    </aside>
  )
}
