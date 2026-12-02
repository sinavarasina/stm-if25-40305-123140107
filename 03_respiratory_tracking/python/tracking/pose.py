import math
from collections.abc import Sequence

from contracts import FrameOutput, PoseLandmark, TrackedPoint
from signal_proc import RespiratoryAnalyzer

LEFT_SHOULDER_IDX = 11
RIGHT_SHOULDER_IDX = 12
MIN_VISIBILITY = 0.5
MIN_SHOULDER_WIDTH = 1e-3


class PoseTracker:
    """Metode B (Pose): ekstraksi gerak vertikal bahu dari landmark 11 dan 12."""

    def __init__(self) -> None:
        self._analyzer = RespiratoryAnalyzer()

    def reset(self) -> None:
        self._analyzer.reset()

    def process(
        self,
        timestamp_ms: float,
        pose_landmarks: Sequence[PoseLandmark] | None,
        fps: float,
    ) -> FrameOutput:
        if not pose_landmarks or len(pose_landmarks) <= RIGHT_SHOULDER_IDX:
            return self._no_target("Bahu belum terdeteksi.", fps)

        left = pose_landmarks[LEFT_SHOULDER_IDX]
        right = pose_landmarks[RIGHT_SHOULDER_IDX]

        if left["visibility"] < MIN_VISIBILITY or right["visibility"] < MIN_VISIBILITY:
            return self._no_target("Pastikan kedua bahu terlihat jelas.", fps)

        lx, ly = float(left["x"]), float(left["y"])
        rx, ry = float(right["x"]), float(right["y"])

        shoulder_width = math.hypot(lx - rx, ly - ry)
        if shoulder_width < MIN_SHOULDER_WIDTH:
            return self._no_target("Posisi bahu terlalu dekat atau tidak valid.", fps)

        # Koordinat y membesar ke bawah; dibalik agar bahu naik (tarik napas) = positif.
        # Dinormalisasi terhadap lebar bahu agar tahan terhadap perubahan jarak duduk.
        y_mid = 0.5 * (ly + ry)
        signal_value = -y_mid / shoulder_width

        analysis = self._analyzer.push(timestamp_ms / 1000.0, signal_value)
        points: list[TrackedPoint] = [
            {"x": lx, "y": ly, "label": "Bahu Kiri"},
            {"x": rx, "y": ry, "label": "Bahu Kanan"},
        ]

        return {
            "status": analysis.status,
            "statusMessage": analysis.status_message,
            "bpm": analysis.bpm,
            "trackedPoints": points,
            "trackedBox": None,
            "rawSignal": analysis.raw_signal,
            "filteredSignal": analysis.filtered_signal,
            "fps": fps,
        }

    @staticmethod
    def _no_target(message: str, fps: float) -> FrameOutput:
        return {
            "status": "no_target",
            "statusMessage": message,
            "bpm": None,
            "trackedPoints": [],
            "trackedBox": None,
            "rawSignal": [],
            "filteredSignal": [],
            "fps": fps,
        }
