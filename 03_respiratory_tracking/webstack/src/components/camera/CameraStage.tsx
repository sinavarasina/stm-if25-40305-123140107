import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, RefObject } from 'react'
import type {
  NormalizedRect,
  TrackedPoint,
  TrackingMethod,
} from '@/types/tracker'
import { drawOverlay } from './drawOverlay'

interface CameraStageProps {
  videoRef: RefObject<HTMLVideoElement | null>
  cameraActive: boolean
  method: TrackingMethod
  trackedBox: NormalizedRect | null
  trackedPoints: TrackedPoint[]
  onSelectRoi: (roi: NormalizedRect) => void
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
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
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const [draftBox, setDraftBox] = useState<NormalizedRect | null>(null)
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const canvas = overlayRef.current
    if (!canvas) return

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect()
      const width = Math.max(1, Math.round(rect.width))
      const height = Math.max(1, Math.round(rect.height))
      setStageSize((prev) =>
        prev.width === width && prev.height === height
          ? prev
          : { width, height },
      )
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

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

  const toNormalized = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ): { x: number; y: number } => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: clamp01((event.clientX - rect.left) / rect.width),
      y: clamp01((event.clientY - rect.top) / rect.height),
    }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!cameraActive || method !== 'classic') return
    event.currentTarget.setPointerCapture(event.pointerId)
    const pt = toNormalized(event)
    dragStartRef.current = pt
    setDraftBox({ x: pt.x, y: pt.y, width: 0, height: 0 })
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = dragStartRef.current
    if (!start) return
    const cur = toNormalized(event)
    setDraftBox({
      x: Math.min(start.x, cur.x),
      y: Math.min(start.y, cur.y),
      width: Math.abs(cur.x - start.x),
      height: Math.abs(cur.y - start.y),
    })
  }

  const handlePointerUp = () => {
    if (!dragStartRef.current) return
    dragStartRef.current = null
    if (draftBox && draftBox.width > 0.03 && draftBox.height > 0.03) {
      onSelectRoi(draftBox)
    }
    setDraftBox(null)
  }

  return (
    <figure className="camera-stage">
      <video ref={videoRef} className="camera-video" playsInline muted />
      <canvas
        ref={overlayRef}
        className={`camera-overlay ${
          cameraActive && method === 'classic' ? 'cursor-crosshair' : ''
        }`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />
      {!cameraActive && (
        <figcaption className="camera-placeholder">
          Tekan Mulai untuk mengaktifkan kamera.
        </figcaption>
      )}
    </figure>
  )
}
