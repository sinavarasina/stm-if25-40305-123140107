import * as Comlink from 'comlink'
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { createFrameGrabber } from '@/services/camera/frameGrabber'
import { detectPoseLandmarks } from '@/services/pose'
import type {
  FrameOutput,
  NormalizedRect,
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

export function useFrameLoop(options: UseFrameLoopOptions): void {
  const { enabled, videoRef, clientRef, landmarkerRef } = options
  const latestRef = useRef(options)

  useEffect(() => {
    latestRef.current = options
  })

  useEffect(() => {
    if (!enabled) return

    const grabber = createFrameGrabber(CAPTURE_WIDTH, CAPTURE_HEIGHT)
    if (!grabber) return

    let rafId = 0
    let inFlight = false
    let lastSentMs = 0
    let cancelled = false

    const tick = (now: number) => {
      if (cancelled) return

      const video = videoRef.current
      const client = clientRef.current
      const { method, roi, onOutput, onError } = latestRef.current

      if (
        !inFlight &&
        client &&
        video &&
        video.readyState >= 2 &&
        now - lastSentMs >= TARGET_INTERVAL_MS
      ) {
        lastSentMs = now
        const bytes = grabber.grab(video)
        const poseLandmarks =
          method === 'pose' && landmarkerRef.current
            ? detectPoseLandmarks(landmarkerRef.current, video, now)
            : null

        inFlight = true
        client.api
          .processFrame(Comlink.transfer(bytes, [bytes.buffer]), {
            width: CAPTURE_WIDTH,
            height: CAPTURE_HEIGHT,
            timestampMs: now,
            method,
            roi,
            poseLandmarks,
          })
          .then((result) => {
            if (!cancelled) onOutput(result)
          })
          .catch((err: unknown) => {
            if (!cancelled) {
              onError(err instanceof Error ? err.message : String(err))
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
