from collections.abc import Sequence
from dataclasses import dataclass, field

import numpy as np
from contracts import FrameOutput, NormalizedRect, PoseLandmark, TrackingMethod

from tracking.classic import ClassicState, step_classic
from tracking.fps import FpsState, tick_fps
from tracking.pose import PoseState, step_pose


@dataclass
class SessionState:
    method: TrackingMethod = "pose"
    fps: FpsState = field(default_factory=FpsState)
    classic: ClassicState = field(default_factory=ClassicState)
    pose: PoseState = field(default_factory=PoseState)


def reset_session(state: SessionState, method: TrackingMethod | None = None) -> None:
    if method is not None:
        state.method = method
    state.fps = FpsState()
    state.classic = ClassicState()
    state.pose = PoseState()


def step_session(
    state: SessionState,
    rgba_bytes: bytes | bytearray | memoryview,
    width: int,
    height: int,
    timestamp_ms: float,
    method: TrackingMethod,
    roi: NormalizedRect | None = None,
    pose_landmarks: Sequence[PoseLandmark] | None = None,
) -> FrameOutput:
    """Jalankan satu frame melalui metode pelacakan aktif."""
    if method != state.method:
        reset_session(state, method)

    fps = tick_fps(state.fps, timestamp_ms)
    frame_rgba = np.frombuffer(rgba_bytes, dtype=np.uint8).reshape((height, width, 4))

    if method == "pose":
        return step_pose(state.pose, timestamp_ms, pose_landmarks, fps)
    return step_classic(state.classic, frame_rgba, timestamp_ms, roi, fps)
