from typing import Literal, TypedDict

TrackingMethod = Literal["classic", "pose"]
PipelineStatus = Literal["waiting", "collecting", "ready", "no_target"]


class NormalizedRect(TypedDict):
    """Bounding box dalam koordinat ternormalisasi [0.0, 1.0]."""

    x: float
    y: float
    width: float
    height: float


class PoseLandmark(TypedDict):
    """Satu titik landmark pose (33 titik)."""

    x: float
    y: float
    z: float
    visibility: float


class TrackedPoint(TypedDict):
    """Titik visualisasi ternormalisasi [0.0, 1.0] untuk overlay."""

    x: float
    y: float
    label: str


class SignalSample(TypedDict):
    """Satu sampel sinyal untuk grafik."""

    t: float
    value: float


class FrameOutput(TypedDict):
    """Kontrak output dari Python ke frontend untuk setiap frame."""

    status: PipelineStatus
    statusMessage: str
    bpm: float | None
    trackedPoints: list[TrackedPoint]
    trackedBox: NormalizedRect | None
    rawSignal: list[SignalSample]
    filteredSignal: list[SignalSample]
    fps: float
