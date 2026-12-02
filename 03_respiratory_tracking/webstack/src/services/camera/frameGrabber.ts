export interface FrameGrabber {
  grab: (video: HTMLVideoElement) => Uint8ClampedArray
}

export function createFrameGrabber(
  width: number,
  height: number,
): FrameGrabber | null {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null

  return {
    grab(video: HTMLVideoElement): Uint8ClampedArray {
      ctx.drawImage(video, 0, 0, width, height)
      return ctx.getImageData(0, 0, width, height).data
    },
  }
}
