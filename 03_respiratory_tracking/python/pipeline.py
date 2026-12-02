"""Entry point modul Python yang dipanggil oleh Pyodide Worker."""

from collections.abc import Sequence

from contracts import FrameOutput, NormalizedRect, PoseLandmark, TrackingMethod
from tracking import SessionState, reset_session, step_session

_state = SessionState()


def reset(method: TrackingMethod | None = None) -> None:
    reset_session(_state, method)


def process_frame(
    rgba_bytes: bytes | bytearray | memoryview,
    width: int,
    height: int,
    timestamp_ms: float,
    method: TrackingMethod,
    roi: NormalizedRect | None = None,
    pose_landmarks: Sequence[PoseLandmark] | None = None,
) -> FrameOutput:
    return step_session(
        _state,
        rgba_bytes=rgba_bytes,
        width=width,
        height=height,
        timestamp_ms=timestamp_ms,
        method=method,
        roi=roi,
        pose_landmarks=pose_landmarks,
    )
