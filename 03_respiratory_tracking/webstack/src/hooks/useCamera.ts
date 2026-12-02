import { useCallback, useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'

export interface UseCameraResult {
  videoRef: RefObject<HTMLVideoElement | null>
  active: boolean
  error: string
  start: () => Promise<boolean>
  stop: () => void
  clearError: () => void
}

export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [active, setActive] = useState(false)
  const [error, setError] = useState('')

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => {
      track.stop()
    })
    streamRef.current = null
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    setActive(false)
  }, [])

  const start = useCallback(async (): Promise<boolean> => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      })
      streamRef.current = stream
      const video = videoRef.current
      if (video) {
        video.srcObject = stream
        await video.play()
      }
      setActive(true)
      return true
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Tidak dapat mengakses kamera.',
      )
      return false
    }
  }, [])

  const clearError = useCallback(() => {
    setError('')
  }, [])

  useEffect(() => stop, [stop])

  return { videoRef, active, error, start, stop, clearError }
}
