from collections.abc import Sequence
from dataclasses import dataclass, field

import numpy as np
from contracts import FrameOutput, PoseLandmark, TrackedPoint, make_frame_output
from signal_proc import AnalyzerState, analyze_sample

LEFT_SHOULDER_IDX = 11
RIGHT_SHOULDER_IDX = 12
MIN_VISIBILITY = 0.5
MIN_SHOULDER_WIDTH = 1e-3


@dataclass
class PoseState:
    analyzer: AnalyzerState = field(default_factory=AnalyzerState)


def step_pose(
    state: PoseState,
    timestamp_ms: float,
    pose_landmarks: Sequence[PoseLandmark] | None,
    fps: float,
) -> FrameOutput:
    """Metode B (Pose): ekstraksi gerak vertikal bahu dari landmark 11 dan 12."""
    if not pose_landmarks or len(pose_landmarks) <= RIGHT_SHOULDER_IDX:
        return make_frame_output("no_target", "Bahu belum terdeteksi.", fps)

    left = pose_landmarks[LEFT_SHOULDER_IDX]
    right = pose_landmarks[RIGHT_SHOULDER_IDX]
    if left["visibility"] < MIN_VISIBILITY or right["visibility"] < MIN_VISIBILITY:
        return make_frame_output(
            "no_target", "Pastikan kedua bahu terlihat jelas.", fps
        )

    p_left = np.array([left["x"], left["y"]], dtype=np.float64)
    p_right = np.array([right["x"], right["y"]], dtype=np.float64)
    shoulder_width = float(np.linalg.norm(p_left - p_right))
    if shoulder_width < MIN_SHOULDER_WIDTH:
        return make_frame_output("no_target", "Posisi bahu tidak valid.", fps)

    # Dibalik (-y) agar bahu naik = positif, dinormalisasi terhadap lebar bahu.
    y_mid = float(0.5 * (p_left[1] + p_right[1]))
    analysis = analyze_sample(
        state.analyzer, timestamp_ms / 1000.0, -y_mid / shoulder_width
    )

    points: list[TrackedPoint] = [
        {"x": float(p_left[0]), "y": float(p_left[1]), "label": "Bahu Kiri"},
        {"x": float(p_right[0]), "y": float(p_right[1]), "label": "Bahu Kanan"},
    ]
    return make_frame_output(
        analysis.status,
        analysis.status_message,
        fps,
        bpm=analysis.bpm,
        points=points,
        raw=analysis.raw_signal,
        filtered=analysis.filtered_signal,
    )
