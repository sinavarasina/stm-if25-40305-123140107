import numpy as np
from scipy.signal import butter, detrend, sosfiltfilt


def resample_uniform(
    times: np.ndarray,
    values: np.ndarray,
    target_fs: float = 15.0,
) -> tuple[np.ndarray, np.ndarray]:
    """Interpolasi sinyal ber-timestamp tidak seragam ke grid waktu tetap."""
    if len(times) < 2:
        return times.copy(), values.copy()

    duration = float(times[-1] - times[0])
    n_samples = max(2, int(round(duration * target_fs)) + 1)
    t_uniform = np.linspace(float(times[0]), float(times[-1]), n_samples)
    v_uniform = np.interp(t_uniform, times, values)
    return t_uniform, v_uniform


def preprocess_signal(
    values: np.ndarray,
    fs: float = 15.0,
    low_hz: float = 0.1,
    high_hz: float = 0.7,
    order: int = 3,
) -> tuple[np.ndarray, np.ndarray]:
    """Buang drift linear lalu terapkan zero-phase Butterworth band-pass filter.

    Mengembalikan pasangan (detrended_raw, filtered).
    """
    if len(values) < 4:
        return values.copy(), values.copy()

    detrended = np.asarray(detrend(values, type="linear"), dtype=np.float64)

    nyquist = 0.5 * fs
    if not (0.0 < low_hz < high_hz < nyquist):
        return detrended, detrended.copy()

    min_len = 3 * (2 * order + 1) + 1
    if len(detrended) < min_len:
        return detrended, detrended.copy()

    sos = butter(order, [low_hz, high_hz], btype="bandpass", fs=fs, output="sos")
    filtered = np.asarray(sosfiltfilt(sos, detrended), dtype=np.float64)
    return detrended, filtered
