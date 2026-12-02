import type { SignalSample } from '@/types/tracker'

export interface TimeBounds {
  tMin: number
  tSpan: number
}

export function getTimeBounds(samples: SignalSample[]): TimeBounds {
  if (samples.length < 2) {
    return { tMin: 0, tSpan: 1 }
  }

  let minT = Infinity
  let maxT = -Infinity
  for (const s of samples) {
    if (s.t < minT) minT = s.t
    if (s.t > maxT) maxT = s.t
  }

  return { tMin: minT, tSpan: maxT - minT || 1 }
}

export function buildPolyline(
  samples: SignalSample[],
  bounds: TimeBounds,
  width: number,
  height: number,
  padding: number,
): string {
  if (samples.length < 2) return ''

  let vMin = Infinity
  let vMax = -Infinity
  for (const s of samples) {
    if (s.value < vMin) vMin = s.value
    if (s.value > vMax) vMax = s.value
  }
  const vSpan = vMax - vMin || 1

  const innerW = width - padding * 2
  const innerH = height - padding * 2

  return samples
    .map((s) => {
      const x = padding + ((s.t - bounds.tMin) / bounds.tSpan) * innerW
      const y = padding + (1 - (s.value - vMin) / vSpan) * innerH
      return `${x.toFixed(1)},${y.toFixed(1)}`
    })
    .join(' ')
}
