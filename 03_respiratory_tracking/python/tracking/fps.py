class FpsMeter:
    """Penghitung FPS berbasis exponential moving average."""

    def __init__(self, alpha: float = 0.2) -> None:
        self._alpha = alpha
        self._last_ms: float | None = None
        self._fps: float = 0.0

    def reset(self) -> None:
        self._last_ms = None
        self._fps = 0.0

    def tick(self, timestamp_ms: float) -> float:
        if self._last_ms is not None:
            dt_sec = (timestamp_ms - self._last_ms) / 1000.0
            if dt_sec > 0:
                inst = 1.0 / dt_sec
                if self._fps == 0.0:
                    self._fps = inst
                else:
                    self._fps = (1.0 - self._alpha) * self._fps + self._alpha * inst
        self._last_ms = timestamp_ms
        return round(self._fps, 1)
