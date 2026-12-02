import math

import cv2
import numpy as np
from contracts import NormalizedRect, PoseLandmark
from tracking import FpsState, SessionState, step_session, tick_fps


def _dummy_rgba(width: int = 64, height: int = 48) -> bytes:
    return np.zeros((height, width, 4), dtype=np.uint8).tobytes()


def _textured_shoulder_frame(
    y_offset: float,
    width: int = 160,
    height: int = 120,
) -> bytes:
    """Buat frame sintetis dengan pola kotak kontras yang bergerak vertikal."""
    frame = np.full((height, width, 4), 255, dtype=np.uint8)
    frame[:, :, :3] = 200
    base_y = int(round(60 + y_offset))

    for cx in range(40, 121, 16):
        cv2.rectangle(
            frame,
            (cx - 4, base_y - 4),
            (cx + 4, base_y + 4),
            (30, 30, 30, 255),
            thickness=-1,
        )
    return frame.tobytes()


def _pose_landmarks_at(y: float, visibility: float = 0.99) -> list[PoseLandmark]:
    landmarks: list[PoseLandmark] = [
        {"x": 0.0, "y": 0.0, "z": 0.0, "visibility": 1.0} for _ in range(33)
    ]
    landmarks[11] = {"x": 0.35, "y": y, "z": 0.0, "visibility": visibility}
    landmarks[12] = {"x": 0.65, "y": y, "z": 0.0, "visibility": visibility}
    return landmarks


def test_tick_fps_tracks_interval() -> None:
    state = FpsState()
    assert tick_fps(state, 1000.0) == 0.0
    assert tick_fps(state, 1050.0) == 20.0


def test_classic_waiting_without_roi() -> None:
    state = SessionState()
    out = step_session(
        state,
        rgba_bytes=_dummy_rgba(),
        width=64,
        height=48,
        timestamp_ms=1000.0,
        method="classic",
        roi=None,
    )
    assert out["status"] == "waiting"
    assert out["bpm"] is None


def test_classic_tracks_vertical_oscillation_bpm() -> None:
    state = SessionState()
    roi: NormalizedRect = {"x": 0.15, "y": 0.25, "width": 0.7, "height": 0.5}
    target_bpm = 15.0
    freq_hz = target_bpm / 60.0

    out = None
    for i in range(240):
        t_sec = i / 15.0
        y_offset = 6.0 * math.sin(2.0 * math.pi * freq_hz * t_sec)
        out = step_session(
            state,
            rgba_bytes=_textured_shoulder_frame(y_offset),
            width=160,
            height=120,
            timestamp_ms=t_sec * 1000.0,
            method="classic",
            roi=roi,
        )

    assert out is not None
    assert out["status"] == "ready"
    assert out["bpm"] is not None
    assert abs(out["bpm"] - target_bpm) < 1.5
    assert len(out["trackedPoints"]) > 0


def test_pose_rejects_low_visibility() -> None:
    state = SessionState()
    out = step_session(
        state,
        rgba_bytes=_dummy_rgba(),
        width=64,
        height=48,
        timestamp_ms=1000.0,
        method="pose",
        pose_landmarks=_pose_landmarks_at(0.5, visibility=0.2),
    )
    assert out["status"] == "no_target"
    assert out["bpm"] is None


def test_pose_tracks_shoulder_oscillation_bpm() -> None:
    state = SessionState()
    target_bpm = 18.0
    freq_hz = target_bpm / 60.0

    out = None
    for i in range(240):
        t_sec = i / 15.0
        y = 0.5 - 0.02 * math.sin(2.0 * math.pi * freq_hz * t_sec)
        out = step_session(
            state,
            rgba_bytes=_dummy_rgba(),
            width=64,
            height=48,
            timestamp_ms=t_sec * 1000.0,
            method="pose",
            pose_landmarks=_pose_landmarks_at(y),
        )

    assert out is not None
    assert out["status"] == "ready"
    assert out["bpm"] is not None
    assert abs(out["bpm"] - target_bpm) < 1.5
    assert len(out["trackedPoints"]) == 2
