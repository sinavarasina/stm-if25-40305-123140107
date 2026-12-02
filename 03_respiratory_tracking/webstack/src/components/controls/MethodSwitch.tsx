import type { TrackingMethod } from '@/types/tracker'

interface MethodSwitchProps {
  method: TrackingMethod
  onChange: (method: TrackingMethod) => void
}

export function MethodSwitch({ method, onChange }: MethodSwitchProps) {
  return (
    <fieldset className="method-switch">
      <legend className="sr-only">Metode Pelacakan</legend>
      <button
        type="button"
        aria-pressed={method === 'classic'}
        className={method === 'classic' ? 'active' : ''}
        onClick={() => onChange('classic')}
      >
        Klasik
      </button>
      <button
        type="button"
        aria-pressed={method === 'pose'}
        className={method === 'pose' ? 'active' : ''}
        onClick={() => onChange('pose')}
      >
        Pose
      </button>
    </fieldset>
  )
}
