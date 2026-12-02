from collections import deque

import numpy as np

SampleDeque = deque[tuple[float, float]]


def append_sample(
    samples: SampleDeque,
    timestamp_sec: float,
    value: float,
    window_sec: float = 25.0,
) -> None:
    """Tambahkan sampel ber-timestamp dan pangkas data di luar jendela waktu."""
    if samples and timestamp_sec <= samples[-1][0]:
        return
    samples.append((timestamp_sec, value))
    cutoff = timestamp_sec - window_sec
    while samples and samples[0][0] < cutoff:
        samples.popleft()


def buffer_duration(samples: SampleDeque) -> float:
    return samples[-1][0] - samples[0][0] if len(samples) >= 2 else 0.0


def buffer_arrays(samples: SampleDeque) -> tuple[np.ndarray, np.ndarray]:
    if not samples:
        empty = np.empty(0, dtype=np.float64)
        return empty, empty.copy()
    arr = np.asarray(samples, dtype=np.float64)
    return arr[:, 0], arr[:, 1]
