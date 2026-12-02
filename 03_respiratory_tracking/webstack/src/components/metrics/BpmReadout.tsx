import type { PipelineStatus } from '@/types/tracker'

interface BpmReadoutProps {
  bpm: number | null
  status: PipelineStatus
  statusMessage: string
  fps: number
}

export function BpmReadout({
  bpm,
  status,
  statusMessage,
  fps,
}: BpmReadoutProps) {
  return (
    <section className="panel" aria-label="Hasil Pengukuran">
      <h2 className="panel-title">Laju Napas</h2>
      <p className="bpm-row">
        <output className="bpm-value">
          {bpm != null ? bpm.toFixed(1) : '--'}
        </output>
        <span className="bpm-unit">napas/menit</span>
      </p>
      <p className="status-message" data-status={status} role="status">
        {statusMessage}
      </p>
      <dl className="meta-list">
        <dt>FPS</dt>
        <dd>{fps}</dd>
      </dl>
    </section>
  )
}
