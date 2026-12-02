import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { useElementSize } from '@/hooks'
import type {
  NormalizedRect,
  TrackedPoint,
  TrackingMethod,
} from '@/types/tracker'
import { drawOverlay } from './drawOverlay'
import { useRoiDrag } from './useRoiDrag'

interface CameraStageProps {
  videoRef: RefObject<HTMLVideoElement | null>
  cameraActive: boolean
  method: TrackingMethod
  trackedBox: NormalizedRect | null
  trackedPoints: TrackedPoint[]
  onSelectRoi: (roi: NormalizedRect) => void
}

export function CameraStage({
  videoRef,
  cameraActive,
  method,
  trackedBox,
  trackedPoints,
  onSelectRoi,
}: CameraStageProps) {
  const overlayRef = useRef<HTMLCanvasElement | null>(null)
  const stageSize = useElementSize(overlayRef)
  const canDragRoi = cameraActive && method === 'classic'
  const { draftBox, onPointerDown, onPointerMove, onPointerUp } = useRoiDrag(
    canDragRoi,
    onSelectRoi,
  )

  useEffect(() => {
    const canvas = overlayRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || stageSize.width === 0 || stageSize.height === 0) {
      return
    }

    const dpr = window.devicePixelRatio || 1
    const targetW = Math.round(stageSize.width * dpr)
    const targetH = Math.round(stageSize.height * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawOverlay(
      ctx,
      stageSize.width,
      stageSize.height,
      draftBox ?? trackedBox,
      draftBox !== null,
      trackedPoints,
    )
  }, [stageSize, trackedBox, trackedPoints, draftBox])

  return (
    <figure className="camera-stage">
      <video ref={videoRef} className="camera-video" playsInline muted />
      <canvas
        ref={overlayRef}
        className={`camera-overlay ${canDragRoi ? 'cursor-crosshair' : ''}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      />
      {!cameraActive && (
        <figcaption className="camera-placeholder">
          Tekan Mulai untuk mengaktifkan kamera.
        </figcaption>
      )}
    </figure>
  )
}
