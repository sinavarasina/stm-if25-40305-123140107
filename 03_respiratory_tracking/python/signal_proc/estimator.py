import numpy as np


def _next_pow2(n: int) -> int:
    p = 1
    while p < n:
        p <<= 1
    return p


def estimate_bpm_fft(
    signal: np.ndarray,
    fs: float = 15.0,
    low_hz: float = 0.1,
    high_hz: float = 0.7,
    min_std: float = 1e-6,
) -> float | None:
    """Estimasi laju napas (napas/menit) dari puncak spektrum FFT ter-window."""
    n = len(signal)
    if n < 16 or float(np.std(signal)) < min_std:
        return None

    windowed = (signal - float(np.mean(signal))) * np.hanning(n)
    n_fft = max(2048, _next_pow2(n * 4))

    spectrum = np.abs(np.fft.rfft(windowed, n=n_fft))
    freqs = np.fft.rfftfreq(n_fft, d=1.0 / fs)

    band_mask = (freqs >= low_hz) & (freqs <= high_hz)
    if not np.any(band_mask):
        return None

    band_indices = np.flatnonzero(band_mask)
    band_mag = spectrum[band_indices]
    local_peak = int(np.argmax(band_mag))
    peak_idx = int(band_indices[local_peak])

    if float(spectrum[peak_idx]) <= 0.0:
        return None

    # Interpolasi parabolik di sekitar bin puncak untuk presisi sub-bin
    peak_freq = float(freqs[peak_idx])
    if 0 < peak_idx < len(spectrum) - 1:
        y0 = float(spectrum[peak_idx - 1])
        y1 = float(spectrum[peak_idx])
        y2 = float(spectrum[peak_idx + 1])
        denom = y0 - 2.0 * y1 + y2
        if abs(denom) > 1e-12:
            delta = 0.5 * (y0 - y2) / denom
            df = float(freqs[1] - freqs[0])
            peak_freq += float(np.clip(delta, -0.5, 0.5)) * df

    return round(peak_freq * 60.0, 1)
