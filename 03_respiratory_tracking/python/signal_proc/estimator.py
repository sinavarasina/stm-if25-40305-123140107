import numpy as np
from scipy.fft import next_fast_len
from scipy.signal import periodogram


def estimate_bpm_fft(
    signal: np.ndarray,
    fs: float = 15.0,
    low_hz: float = 0.1,
    high_hz: float = 0.7,
    min_std: float = 1e-6,
) -> float | None:
    """Estimasi laju napas (napas/menit) dari puncak PSD (Hann periodogram)."""
    if len(signal) < 16 or float(np.std(signal)) < min_std:
        return None

    nfft = max(2048, next_fast_len(len(signal) * 8))
    freqs, psd = periodogram(
        signal, fs=fs, window="hann", nfft=nfft, detrend="constant"
    )

    mask = (freqs >= low_hz) & (freqs <= high_hz)
    if not np.any(mask):
        return None

    band_freqs = freqs[mask]
    band_psd = psd[mask]
    peak_idx = int(np.argmax(band_psd))
    if float(band_psd[peak_idx]) <= 0.0:
        return None

    return round(float(band_freqs[peak_idx]) * 60.0, 1)
