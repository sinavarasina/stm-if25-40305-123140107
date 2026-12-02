from dataclasses import dataclass, field

import cv2
import numpy as np
from contracts import FrameOutput, NormalizedRect, make_frame_output
from signal_proc import AnalyzerState, analyze_sample

from tracking.optical_flow import (
    detect_features,
    normalize_points,
    preprocess_gray,
    roi_to_pixels,
    track_vertical_shift,
)

MIN_ACTIVE_POINTS = 5
_CLAHE = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))


@dataclass
class ClassicState:
    analyzer: AnalyzerState = field(default_factory=AnalyzerState)
    prev_gray: np.ndarray | None = None
    prev_pts: np.ndarray | None = None
    last_roi: NormalizedRect | None = None
    cum_y: float = 0.0


def _reset_classic(state: ClassicState, roi: NormalizedRect | None = None) -> None:
    state.analyzer = AnalyzerState()
    state.prev_gray = None
    state.prev_pts = None
    state.last_roi = roi
    state.cum_y = 0.0


def step_classic(
    state: ClassicState,
    frame_rgba: np.ndarray,
    timestamp_ms: float,
    roi: NormalizedRect | None,
    fps: float,
) -> FrameOutput:
    """Metode A (Klasik): CLAHE + Lucas-Kanade sparse optical flow pada ROI bahu."""
    if roi is None:
        if state.last_roi is not None:
            _reset_classic(state)
        return make_frame_output("waiting", "Seret kotak ROI di area bahu.", fps)

    if state.last_roi != roi:
        _reset_classic(state, roi)

    height, width = frame_rgba.shape[:2]
    box = roi_to_pixels(roi, width, height)
    roi_h = max(1, box[3] - box[1])
    gray = preprocess_gray(frame_rgba, _CLAHE)

    if (
        state.prev_gray is None
        or state.prev_pts is None
        or len(state.prev_pts) < MIN_ACTIVE_POINTS
    ):
        state.prev_gray = gray
        state.prev_pts = detect_features(gray, box)
        if state.prev_pts is None:
            return make_frame_output(
                "no_target",
                "Fitur kurang jelas di ROI. Pilih area tepi bahu.",
                fps,
                box=roi,
            )
        return make_frame_output(
            "collecting",
            "Menginisialisasi titik pelacakan...",
            fps,
            points=normalize_points(state.prev_pts, width, height),
            box=roi,
        )

    next_pts, median_dy = track_vertical_shift(
        state.prev_gray, gray, state.prev_pts, box
    )
    state.prev_gray = gray

    if next_pts is None or median_dy is None:
        state.prev_pts = detect_features(gray, box)
        return make_frame_output(
            "no_target",
            "Pelacakan terputus, mendeteksi ulang titik...",
            fps,
            box=roi,
        )

    # Dibalik agar gerak naik = positif, dinormalisasi terhadap tinggi ROI.
    state.cum_y += -median_dy / float(roi_h)
    state.prev_pts = (
        detect_features(gray, box) if len(next_pts) < MIN_ACTIVE_POINTS else next_pts
    )

    analysis = analyze_sample(state.analyzer, timestamp_ms / 1000.0, state.cum_y)
    return make_frame_output(
        analysis.status,
        analysis.status_message,
        fps,
        bpm=analysis.bpm,
        points=normalize_points(state.prev_pts, width, height),
        box=roi,
        raw=analysis.raw_signal,
        filtered=analysis.filtered_signal,
    )
