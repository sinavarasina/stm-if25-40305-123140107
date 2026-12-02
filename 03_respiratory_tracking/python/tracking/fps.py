from dataclasses import dataclass


@dataclass
class FpsState:
    alpha: float = 0.2
    last_ms: float | None = None
    fps: float = 0.0


def tick_fps(state: FpsState, timestamp_ms: float) -> float:
    """Hitung FPS memakai exponential moving average."""
    if state.last_ms is not None:
        dt_sec = (timestamp_ms - state.last_ms) / 1000.0
        if dt_sec > 0:
            inst = 1.0 / dt_sec
            state.fps = (
                inst
                if state.fps == 0.0
                else (1.0 - state.alpha) * state.fps + state.alpha * inst
            )
    state.last_ms = timestamp_ms
    return round(state.fps, 1)
