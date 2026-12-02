from dataclasses import dataclass

import numpy as np
from contracts import PipelineStatus, SignalSample

from signal_proc.buffer import SignalBuffer
from signal_proc.estimator import estimate_bpm_fft
from signal_proc.preprocess import preprocess_signal, resample_uniform


@dataclass(frozen=True)
class AnalysisResult:
    status: PipelineStatus
    status_message: str
    bpm: float | None
    raw_signal: list[SignalSample]
    filtered_signal: list[SignalSample]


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


class RespiratoryAnalyzer:
    """Pipeline sinyal: buffer -> resample -> detrend + bandpass -> estimasi BPM."""

    def __init__(
        self,
        window_sec: float = 25.0,
        min_window_sec: float = 10.0,
        target_fs: float = 15.0,
        low_hz: float = 0.1,
        high_hz: float = 0.7,
        update_interval_sec: float = 0.5,
        bpm_ema_alpha: float = 0.25,
    ) -> None:
        self._buffer = SignalBuffer(window_sec=window_sec)
        self._min_window_sec = min_window_sec
        self._target_fs = target_fs
        self._low_hz = low_hz
        self._high_hz = high_hz
        self._update_interval_sec = update_interval_sec
        self._bpm_ema_alpha = bpm_ema_alpha
        self._last_estimate_sec: float | None = None
        self._smoothed_bpm: float | None = None

    def reset(self) -> None:
        self._buffer.reset()
        self._last_estimate_sec = None
        self._smoothed_bpm = None

    def push(self, timestamp_sec: float, value: float) -> AnalysisResult:
        self._buffer.append(timestamp_sec, value)
        duration = self._buffer.duration_sec

        times, values = self._buffer.to_arrays()
        t_u, v_u = resample_uniform(times, values, target_fs=self._target_fs)
        raw_detrended, filtered = preprocess_signal(
            v_u,
            fs=self._target_fs,
            low_hz=self._low_hz,
            high_hz=self._high_hz,
        )

        raw_samples = _to_chart_samples(t_u, raw_detrended)
        filtered_samples = _to_chart_samples(t_u, filtered)

        if duration < self._min_window_sec:
            remaining = max(1, int(round(self._min_window_sec - duration)))
            return AnalysisResult(
                status="collecting",
                status_message=f"Mengumpulkan data ({remaining} detik lagi)...",
                bpm=None,
                raw_signal=raw_samples,
                filtered_signal=filtered_samples,
            )

        should_update = (
            self._last_estimate_sec is None
            or (timestamp_sec - self._last_estimate_sec) >= self._update_interval_sec
        )
        if should_update:
            self._last_estimate_sec = timestamp_sec
            inst_bpm = estimate_bpm_fft(
                filtered,
                fs=self._target_fs,
                low_hz=self._low_hz,
                high_hz=self._high_hz,
            )
            if inst_bpm is not None:
                if self._smoothed_bpm is None:
                    self._smoothed_bpm = inst_bpm
                else:
                    a = self._bpm_ema_alpha
                    self._smoothed_bpm = round(
                        (1.0 - a) * self._smoothed_bpm + a * inst_bpm, 1
                    )

        if self._smoothed_bpm is None:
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
            bpm=self._smoothed_bpm,
            raw_signal=raw_samples,
            filtered_signal=filtered_samples,
        )
