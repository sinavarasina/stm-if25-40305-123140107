export type TrackingMethod = 'classic' | 'pose'

export type PipelineStatus = 'waiting' | 'collecting' | 'ready' | 'no_target'

export interface NormalizedRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PoseLandmark {
  x: number
  y: number
  z: number
  visibility: number
}

export interface TrackedPoint {
  x: number
  y: number
  label: string
}

export interface SignalSample {
  t: number
  value: number
}

export interface FrameMeta {
  width: number
  height: number
  timestampMs: number
  method: TrackingMethod
  roi: NormalizedRect | null
  poseLandmarks: PoseLandmark[] | null
}

export interface FrameOutput {
  status: PipelineStatus
  statusMessage: string
  bpm: number | null
  trackedPoints: TrackedPoint[]
  trackedBox: NormalizedRect | null
  rawSignal: SignalSample[]
  filteredSignal: SignalSample[]
  fps: number
}
