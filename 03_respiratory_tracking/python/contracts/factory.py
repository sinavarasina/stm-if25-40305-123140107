from collections.abc import Sequence

from contracts.types import (
    FrameOutput,
    NormalizedRect,
    PipelineStatus,
    SignalSample,
    TrackedPoint,
)


def make_frame_output(
    status: PipelineStatus,
    message: str,
    fps: float,
    *,
    bpm: float | None = None,
    points: Sequence[TrackedPoint] = (),
    box: NormalizedRect | None = None,
    raw: Sequence[SignalSample] = (),
    filtered: Sequence[SignalSample] = (),
) -> FrameOutput:
    return {
        "status": status,
        "statusMessage": message,
        "bpm": bpm,
        "trackedPoints": list(points),
        "trackedBox": box,
        "rawSignal": list(raw),
        "filteredSignal": list(filtered),
        "fps": fps,
    }
