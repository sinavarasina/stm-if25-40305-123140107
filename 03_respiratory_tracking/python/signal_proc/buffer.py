from collections import deque

import numpy as np


class SignalBuffer:
    """Buffer sliding-window berbasis timestamp untuk sinyal 1D."""

    def __init__(self, window_sec: float = 25.0) -> None:
        self._window_sec = window_sec
        self._samples: deque[tuple[float, float]] = deque()

    def reset(self) -> None:
        self._samples.clear()

    def append(self, timestamp_sec: float, value: float) -> None:
        if self._samples and timestamp_sec <= self._samples[-1][0]:
            return
        self._samples.append((timestamp_sec, value))
        cutoff = timestamp_sec - self._window_sec
        while self._samples and self._samples[0][0] < cutoff:
            self._samples.popleft()

    @property
    def duration_sec(self) -> float:
        if len(self._samples) < 2:
            return 0.0
        return self._samples[-1][0] - self._samples[0][0]

    def __len__(self) -> int:
        return len(self._samples)

    def to_arrays(self) -> tuple[np.ndarray, np.ndarray]:
        if not self._samples:
            return np.empty(0, dtype=np.float64), np.empty(0, dtype=np.float64)
        times = np.fromiter(
            (t for t, _ in self._samples), dtype=np.float64, count=len(self._samples)
        )
        values = np.fromiter(
            (v for _, v in self._samples), dtype=np.float64, count=len(self._samples)
        )
        return times, values
