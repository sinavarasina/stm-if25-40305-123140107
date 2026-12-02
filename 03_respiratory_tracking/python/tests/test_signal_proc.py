import math

import numpy as np
import pytest
from signal_proc import (
    RespiratoryAnalyzer,
    SignalBuffer,
    estimate_bpm_fft,
    preprocess_signal,
    resample_uniform,
)


def test_signal_buffer_trims_old_samples() -> None:
    buf = SignalBuffer(window_sec=10.0)
    for t in range(20):
        buf.append(float(t), float(t))
    assert buf.duration_sec == pytest.approx(10.0)
    times, _ = buf.to_arrays()
    assert times[0] >= 9.0


@pytest.mark.parametrize("target_bpm", [9.0, 15.0, 24.0])
def test_fft_recovers_synthetic_bpm_with_drift_and_noise(target_bpm: float) -> None:
    rng = np.random.default_rng(42)
    freq_hz = target_bpm / 60.0

    # Timestamp tidak seragam (simulasi FPS webcam berfluktuasi 12-22 FPS)
    dt = rng.uniform(1.0 / 22.0, 1.0 / 12.0, size=320)
    times = np.cumsum(dt)
    pure = np.sin(2.0 * math.pi * freq_hz * times)
    drift = 0.08 * times
    hf_noise = 0.35 * np.sin(2.0 * math.pi * 2.5 * times) + rng.normal(
        0.0, 0.1, size=len(times)
    )

    _, v_u = resample_uniform(times, pure + drift + hf_noise, target_fs=15.0)
    _, filtered = preprocess_signal(v_u, fs=15.0)
    bpm = estimate_bpm_fft(filtered, fs=15.0)

    assert bpm is not None
    assert abs(bpm - target_bpm) < 1.0


def test_analyzer_transitions_from_collecting_to_ready() -> None:
    analyzer = RespiratoryAnalyzer(window_sec=20.0, min_window_sec=10.0)
    freq_hz = 16.0 / 60.0

    early = analyzer.push(1.0, 0.0)
    assert early.status == "collecting"
    assert early.bpm is None

    last = early
    for i in range(1, 260):
        t = 1.0 + i * (1.0 / 15.0)
        last = analyzer.push(t, math.sin(2.0 * math.pi * freq_hz * t))

    assert last.status == "ready"
    assert last.bpm is not None
    assert abs(last.bpm - 16.0) < 1.2
    assert len(last.raw_signal) > 0
    assert len(last.filtered_signal) > 0
