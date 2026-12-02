import cv2
import numpy as np
from contracts import NormalizedRect, TrackedPoint

MIN_ROI_PX = 8
MAX_CORNERS = 25
_LK_CRITERIA = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 10, 0.03)


def preprocess_gray(frame_rgba: np.ndarray, clahe: cv2.CLAHE) -> np.ndarray:
    gray = cv2.cvtColor(frame_rgba, cv2.COLOR_RGBA2GRAY)
    return clahe.apply(cv2.GaussianBlur(gray, (5, 5), 0))


def roi_to_pixels(
    roi: NormalizedRect, width: int, height: int
) -> tuple[int, int, int, int]:
    x0 = int(np.clip(round(roi["x"] * width), 0, width - 1))
    y0 = int(np.clip(round(roi["y"] * height), 0, height - 1))
    x1 = int(np.clip(round((roi["x"] + roi["width"]) * width), x0 + 1, width))
    y1 = int(np.clip(round((roi["y"] + roi["height"]) * height), y0 + 1, height))
    return x0, y0, x1, y1


def detect_features(
    gray: np.ndarray, box: tuple[int, int, int, int]
) -> np.ndarray | None:
    x0, y0, x1, y1 = box
    if (x1 - x0) < MIN_ROI_PX or (y1 - y0) < MIN_ROI_PX:
        return None

    mask = np.zeros(gray.shape, dtype=np.uint8)
    mask[y0:y1, x0:x1] = 255
    pts = cv2.goodFeaturesToTrack(
        gray,
        maxCorners=MAX_CORNERS,
        qualityLevel=0.05,
        minDistance=6,
        blockSize=7,
        mask=mask,
    )
    return None if pts is None or len(pts) == 0 else np.asarray(pts, dtype=np.float32)


def track_vertical_shift(
    prev_gray: np.ndarray,
    gray: np.ndarray,
    prev_pts: np.ndarray,
    box: tuple[int, int, int, int],
) -> tuple[np.ndarray | None, float | None]:
    """Lacak titik dengan Lucas-Kanade dan kembalikan (next_pts, median_dy)."""
    next_pts, status, _ = cv2.calcOpticalFlowPyrLK(
        prev_gray,
        gray,
        prev_pts,
        np.empty_like(prev_pts),
        winSize=(15, 15),
        maxLevel=2,
        criteria=_LK_CRITERIA,
    )
    if next_pts is None or status is None:
        return None, None

    x0, y0, x1, y1 = box
    valid = status.reshape(-1) == 1
    prev_xy = prev_pts.reshape(-1, 2)[valid]
    next_xy = next_pts.reshape(-1, 2)[valid]

    in_box = (
        (next_xy[:, 0] >= x0)
        & (next_xy[:, 0] <= x1)
        & (next_xy[:, 1] >= y0)
        & (next_xy[:, 1] <= y1)
    )
    prev_good, next_good = prev_xy[in_box], next_xy[in_box]
    if len(next_good) == 0:
        return None, None

    median_dy = float(np.median(next_good[:, 1] - prev_good[:, 1]))
    return next_good.reshape(-1, 1, 2).astype(np.float32), median_dy


def normalize_points(
    pts: np.ndarray | None, width: int, height: int
) -> list[TrackedPoint]:
    if pts is None:
        return []
    return [
        {"x": float(x) / width, "y": float(y) / height, "label": ""}
        for x, y in pts.reshape(-1, 2)
    ]
