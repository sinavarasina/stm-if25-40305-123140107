import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { getPoseLandmarker } from '@/services/pose'

export interface UsePoseLandmarkerResult {
  landmarkerRef: RefObject<PoseLandmarker | null>
  error: string
}

export function usePoseLandmarker(enabled: boolean): UsePoseLandmarkerResult {
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!enabled) return
    let active = true

    void getPoseLandmarker()
      .then((landmarker) => {
        if (active) {
          landmarkerRef.current = landmarker
          setError('')
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            `Gagal memuat model pose: ${
              err instanceof Error ? err.message : String(err)
            }`,
          )
        }
      })

    return () => {
      active = false
    }
  }, [enabled])

  return { landmarkerRef, error }
}
