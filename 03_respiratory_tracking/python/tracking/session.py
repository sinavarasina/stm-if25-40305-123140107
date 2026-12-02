from collections.abc import Sequence

import numpy as np
from contracts import FrameOutput, NormalizedRect, PoseLandmark, TrackingMethod

from tracking.classic import ClassicTracker
from tracking.fps import FpsMeter
from tracking.pose import PoseTracker


class RespiratorySession:
    """Orkestrator sesi pelacakan frame-by-frame."""

    def __init__(self) -> None:
        self._method: TrackingMethod = "pose"
        self._fps = FpsMeter()
        self._classic = ClassicTracker()
        self._pose = PoseTracker()

    def reset(self, method: TrackingMethod | None = None) -> None:
        if method is not None:
            self._method = method
        self._fps.reset()
        self._classic.reset()
        self._pose.reset()

    def process_frame(
        self,
        rgba_bytes: bytes | bytearray | memoryview,
        width: int,
        height: int,
        timestamp_ms: float,
        method: TrackingMethod,
        roi: NormalizedRect | None = None,
        pose_landmarks: Sequence[PoseLandmark] | None = None,
    ) -> FrameOutput:
        if method != self._method:
            self.reset(method)

        fps = self._fps.tick(timestamp_ms)
        frame_rgba = np.frombuffer(rgba_bytes, dtype=np.uint8).reshape(
            (height, width, 4)
        )

        if method == "pose":
            return self._pose.process(timestamp_ms, pose_landmarks, fps)
        return self._classic.process(frame_rgba, timestamp_ms, roi, fps)
