import type { TrackingMethod } from '@/types/tracker'
import { MethodSwitch } from './MethodSwitch'
import { SessionActions } from './SessionActions'

interface ControlBarProps {
  method: TrackingMethod
  ready: boolean
  cameraActive: boolean
  canClearRoi: boolean
  onMethodChange: (method: TrackingMethod) => void
  onStart: () => void
  onStop: () => void
  onReset: () => void
  onClearRoi: () => void
}

export function ControlBar({
  method,
  ready,
  cameraActive,
  canClearRoi,
  onMethodChange,
  onStart,
  onStop,
  onReset,
  onClearRoi,
}: ControlBarProps) {
  return (
    <section className="control-bar" aria-label="Kontrol Pelacakan">
      <MethodSwitch method={method} onChange={onMethodChange} />
      <SessionActions
        ready={ready}
        cameraActive={cameraActive}
        canClearRoi={canClearRoi}
        onStart={onStart}
        onStop={onStop}
        onReset={onReset}
        onClearRoi={onClearRoi}
      />
    </section>
  )
}
