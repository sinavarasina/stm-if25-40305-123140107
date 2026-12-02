"""Entry point modul Python yang dipanggil oleh Pyodide Worker."""

from collections.abc import Sequence

from contracts import FrameOutput, NormalizedRect, PoseLandmark, TrackingMethod
from tracking import RespiratorySession

_session = RespiratorySession()


def reset(method: TrackingMethod | None = None) -> None:
    _session.reset(method)


def process_frame(
    rgba_bytes: bytes | bytearray | memoryview,
    width: int,
    height: int,
    timestamp_ms: float,
    method: TrackingMethod,
    roi: NormalizedRect | None = None,
    pose_landmarks: Sequence[PoseLandmark] | None = None,
) -> FrameOutput:
    return _session.process_frame(
        rgba_bytes=rgba_bytes,
        width=width,
        height=height,
        timestamp_ms=timestamp_ms,
        method=method,
        roi=roi,
        pose_landmarks=pose_landmarks,
    )
