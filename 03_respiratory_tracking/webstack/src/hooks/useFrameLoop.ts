import * as Comlink from 'comlink'
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { detectPoseLandmarks } from '@/services/pose'
import type {
  FrameOutput,
  NormalizedRect,
  PoseLandmark,
  TrackingMethod,
} from '@/types/tracker'
import type { PyodideClient } from '@/workers/pyodide'

const CAPTURE_WIDTH = 320
const CAPTURE_HEIGHT = 240
const TARGET_INTERVAL_MS = 1000 / 20

interface UseFrameLoopOptions {
  enabled: boolean
  videoRef: RefObject<HTMLVideoElement | null>
  clientRef: RefObject<PyodideClient | null>
  landmarkerRef: RefObject<PoseLandmarker | null>
  method: TrackingMethod
  roi: NormalizedRect | null
  onOutput: (output: FrameOutput) => void
  onError: (message: string) => void
}

export function useFrameLoop({
  enabled,
  videoRef,
  clientRef,
  landmarkerRef,
  method,
  roi,
  onOutput,
  onError,
}: UseFrameLoopOptions): void {
  const methodRef = useRef(method)
  const roiRef = useRef(roi)
  const onOutputRef = useRef(onOutput)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    methodRef.current = method
  }, [method])

  useEffect(() => {
    roiRef.current = roi
  }, [roi])

  useEffect(() => {
    onOutputRef.current = onOutput
    onErrorRef.current = onError
  }, [onOutput, onError])

  useEffect(() => {
    if (!enabled) return

    const canvas = document.createElement('canvas')
    canvas.width = CAPTURE_WIDTH
    canvas.height = CAPTURE_HEIGHT
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return

    let rafId = 0
    let inFlight = false
    let lastSentMs = 0
    let cancelled = false

    const tick = (now: number) => {
      if (cancelled) return

      const video = videoRef.current
      const client = clientRef.current

      if (
        !inFlight &&
        client &&
        video &&
        video.readyState >= 2 &&
        now - lastSentMs >= TARGET_INTERVAL_MS
      ) {
        lastSentMs = now
        ctx.drawImage(video, 0, 0, CAPTURE_WIDTH, CAPTURE_HEIGHT)
        const bytes = ctx.getImageData(0, 0, CAPTURE_WIDTH, CAPTURE_HEIGHT).data

        let poseLandmarks: PoseLandmark[] | null = null
        if (methodRef.current === 'pose' && landmarkerRef.current) {
          poseLandmarks = detectPoseLandmarks(landmarkerRef.current, video, now)
        }

        inFlight = true
        client.api
          .processFrame(Comlink.transfer(bytes, [bytes.buffer]), {
            width: CAPTURE_WIDTH,
            height: CAPTURE_HEIGHT,
            timestampMs: now,
            method: methodRef.current,
            roi: roiRef.current,
            poseLandmarks,
          })
          .then((result) => {
            if (!cancelled) {
              onOutputRef.current(result)
            }
          })
          .catch((err: unknown) => {
            if (!cancelled) {
              onErrorRef.current(
                err instanceof Error ? err.message : String(err),
              )
            }
          })
          .finally(() => {
            inFlight = false
          })
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      cancelled = true
      cancelAnimationFrame(rafId)
    }
  }, [enabled, videoRef, clientRef, landmarkerRef])
}
