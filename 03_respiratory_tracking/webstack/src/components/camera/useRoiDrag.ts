import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { NormalizedRect } from '@/types/tracker'

const MIN_ROI_SIZE = 0.03

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value))
}

function getNormalizedPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  return {
    x: clamp01((event.clientX - rect.left) / rect.width),
    y: clamp01((event.clientY - rect.top) / rect.height),
  }
}

export function useRoiDrag(
  enabled: boolean,
  onSelect: (roi: NormalizedRect) => void,
) {
  const startRef = useRef<{ x: number; y: number } | null>(null)
  const [draftBox, setDraftBox] = useState<NormalizedRect | null>(null)

  const onPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!enabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    const pt = getNormalizedPoint(event)
    startRef.current = pt
    setDraftBox({ x: pt.x, y: pt.y, width: 0, height: 0 })
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = startRef.current
    if (!start) return
    const cur = getNormalizedPoint(event)
    setDraftBox({
      x: Math.min(start.x, cur.x),
      y: Math.min(start.y, cur.y),
      width: Math.abs(cur.x - start.x),
      height: Math.abs(cur.y - start.y),
    })
  }

  const onPointerUp = () => {
    if (!startRef.current) return
    startRef.current = null
    if (
      draftBox &&
      draftBox.width > MIN_ROI_SIZE &&
      draftBox.height > MIN_ROI_SIZE
    ) {
      onSelect(draftBox)
    }
    setDraftBox(null)
  }

  return { draftBox, onPointerDown, onPointerMove, onPointerUp }
}
