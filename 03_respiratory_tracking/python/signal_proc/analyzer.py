from collections import deque
from dataclasses import dataclass, field

import numpy as np
from contracts import PipelineStatus, SignalSample

from signal_proc.buffer import (
    SampleDeque,
    append_sample,
    buffer_arrays,
    buffer_duration,
)
from signal_proc.estimator import estimate_bpm_fft
from signal_proc.preprocess import preprocess_signal, resample_uniform


@dataclass(frozen=True)
class AnalysisResult:
    status: PipelineStatus
    status_message: str
    bpm: float | None
    raw_signal: list[SignalSample]
    filtered_signal: list[SignalSample]


@dataclass
class AnalyzerState:
    window_sec: float = 25.0
    min_window_sec: float = 10.0
    target_fs: float = 15.0
    low_hz: float = 0.1
    high_hz: float = 0.7
    update_interval_sec: float = 0.5
    bpm_ema_alpha: float = 0.25
    samples: SampleDeque = field(default_factory=deque)
    last_estimate_sec: float | None = None
    smoothed_bpm: float | None = None


def _to_chart_samples(
    times: np.ndarray,
    values: np.ndarray,
    max_points: int = 180,
) -> list[SignalSample]:
    n = len(times)
    if n == 0:
        return []
    t0 = float(times[0])
    step = max(1, n // max_points)
    return [
        {"t": round(float(times[i] - t0), 3), "value": round(float(values[i]), 6)}
        for i in range(0, n, step)
    ]


def analyze_sample(
    state: AnalyzerState,
    timestamp_sec: float,
    value: float,
) -> AnalysisResult:
    """Jalankan pipa sinyal: buffer -> resample -> detrend + bandpass -> BPM."""
    append_sample(state.samples, timestamp_sec, value, window_sec=state.window_sec)
    duration = buffer_duration(state.samples)

    times, values = buffer_arrays(state.samples)
    t_u, v_u = resample_uniform(times, values, target_fs=state.target_fs)
    raw_detrended, filtered = preprocess_signal(
        v_u,
        fs=state.target_fs,
        low_hz=state.low_hz,
        high_hz=state.high_hz,
    )

    raw_samples = _to_chart_samples(t_u, raw_detrended)
    filtered_samples = _to_chart_samples(t_u, filtered)

    if duration < state.min_window_sec:
        remaining = max(1, int(round(state.min_window_sec - duration)))
        return AnalysisResult(
            status="collecting",
            status_message=f"Mengumpulkan data ({remaining} detik lagi)...",
            bpm=None,
            raw_signal=raw_samples,
            filtered_signal=filtered_samples,
        )

    due = (
        state.last_estimate_sec is None
        or (timestamp_sec - state.last_estimate_sec) >= state.update_interval_sec
    )
    if due:
        state.last_estimate_sec = timestamp_sec
        inst_bpm = estimate_bpm_fft(
            filtered,
            fs=state.target_fs,
            low_hz=state.low_hz,
            high_hz=state.high_hz,
        )
        if inst_bpm is not None:
            a = state.bpm_ema_alpha
            state.smoothed_bpm = (
                inst_bpm
                if state.smoothed_bpm is None
                else round((1.0 - a) * state.smoothed_bpm + a * inst_bpm, 1)
            )

    if state.smoothed_bpm is None:
        return AnalysisResult(
            status="collecting",
            status_message="Menunggu sinyal napas stabil...",
            bpm=None,
            raw_signal=raw_samples,
            filtered_signal=filtered_samples,
        )

    return AnalysisResult(
        status="ready",
        status_message="Pelacakan aktif.",
        bpm=state.smoothed_bpm,
        raw_signal=raw_samples,
        filtered_signal=filtered_samples,
    )
