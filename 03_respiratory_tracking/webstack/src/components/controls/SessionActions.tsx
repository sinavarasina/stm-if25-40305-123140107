interface SessionActionsProps {
  ready: boolean
  cameraActive: boolean
  canClearRoi: boolean
  onStart: () => void
  onStop: () => void
  onReset: () => void
  onClearRoi: () => void
}

export function SessionActions({
  ready,
  cameraActive,
  canClearRoi,
  onStart,
  onStop,
  onReset,
  onClearRoi,
}: SessionActionsProps) {
  return (
    <menu className="action-menu">
      <li>
        {!cameraActive ? (
          <button
            type="button"
            className="btn-primary"
            disabled={!ready}
            onClick={onStart}
          >
            Mulai
          </button>
        ) : (
          <button type="button" className="btn-danger" onClick={onStop}>
            Berhenti
          </button>
        )}
      </li>
      <li>
        <button type="button" disabled={!cameraActive} onClick={onReset}>
          Reset
        </button>
      </li>
      {canClearRoi && (
        <li>
          <button type="button" onClick={onClearRoi}>
            Hapus ROI
          </button>
        </li>
      )}
    </menu>
  )
}
