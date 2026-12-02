import cv2
import numpy as np
from contracts import FrameOutput, NormalizedRect, TrackedPoint
from signal_proc import RespiratoryAnalyzer

MIN_ACTIVE_POINTS = 5
MAX_CORNERS = 25
MIN_ROI_PX = 8

_LK_CRITERIA = (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 10, 0.03)


def _roi_to_pixels(
    roi: NormalizedRect,
    width: int,
    height: int,
) -> tuple[int, int, int, int]:
    x0 = max(0, min(width - 1, int(round(roi["x"] * width))))
    y0 = max(0, min(height - 1, int(round(roi["y"] * height))))
    x1 = max(x0 + 1, min(width, int(round((roi["x"] + roi["width"]) * width))))
    y1 = max(y0 + 1, min(height, int(round((roi["y"] + roi["height"]) * height))))
    return x0, y0, x1, y1


def _detect_roi_points(
    gray: np.ndarray,
    box: tuple[int, int, int, int],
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
    if pts is None or len(pts) == 0:
        return None
    return np.asarray(pts, dtype=np.float32)


class ClassicTracker:
    """Metode A (Klasik): CLAHE + Lucas-Kanade sparse optical flow pada ROI bahu."""

    def __init__(self) -> None:
        self._analyzer = RespiratoryAnalyzer()
        self._clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        self._prev_gray: np.ndarray | None = None
        self._prev_pts: np.ndarray | None = None
        self._last_roi: NormalizedRect | None = None
        self._cum_y: float = 0.0

    def reset(self) -> None:
        self._analyzer.reset()
        self._prev_gray = None
        self._prev_pts = None
        self._last_roi = None
        self._cum_y = 0.0

    def _preprocess_frame(self, frame_rgba: np.ndarray) -> np.ndarray:
        gray = cv2.cvtColor(frame_rgba, cv2.COLOR_RGBA2GRAY)
        blurred = cv2.GaussianBlur(gray, (5, 5), 0)
        return self._clahe.apply(blurred)

    def process(
        self,
        frame_rgba: np.ndarray,
        timestamp_ms: float,
        roi: NormalizedRect | None,
        fps: float,
    ) -> FrameOutput:
        if roi is None:
            if self._last_roi is not None:
                self.reset()
            return {
                "status": "waiting",
                "statusMessage": "Seret kotak ROI di area bahu.",
                "bpm": None,
                "trackedPoints": [],
                "trackedBox": None,
                "rawSignal": [],
                "filteredSignal": [],
                "fps": fps,
            }

        if self._last_roi != roi:
            self.reset()
            self._last_roi = roi

        height, width = frame_rgba.shape[:2]
        box = _roi_to_pixels(roi, width, height)
        x0, y0, x1, y1 = box
        roi_h = max(1, y1 - y0)

        gray = self._preprocess_frame(frame_rgba)

        if (
            self._prev_gray is None
            or self._prev_pts is None
            or len(self._prev_pts) < MIN_ACTIVE_POINTS
        ):
            self._prev_gray = gray
            self._prev_pts = _detect_roi_points(gray, box)
            if self._prev_pts is None:
                return {
                    "status": "no_target",
                    "statusMessage": "Fitur kurang jelas di ROI. Pilih area tepi bahu.",
                    "bpm": None,
                    "trackedPoints": [],
                    "trackedBox": roi,
                    "rawSignal": [],
                    "filteredSignal": [],
                    "fps": fps,
                }
            return {
                "status": "collecting",
                "statusMessage": "Menginisialisasi titik pelacakan...",
                "bpm": None,
                "trackedPoints": self._format_points(self._prev_pts, width, height),
                "trackedBox": roi,
                "rawSignal": [],
                "filteredSignal": [],
                "fps": fps,
            }

        next_pts, status, _err = cv2.calcOpticalFlowPyrLK(
            self._prev_gray,
            gray,
            self._prev_pts,
            np.empty_like(self._prev_pts),
            winSize=(15, 15),
            maxLevel=2,
            criteria=_LK_CRITERIA,
        )

        if next_pts is None or status is None:
            self._prev_gray = gray
            self._prev_pts = _detect_roi_points(gray, box)
            return {
                "status": "no_target",
                "statusMessage": "Pelacakan terputus, mendeteksi ulang titik...",
                "bpm": None,
                "trackedPoints": [],
                "trackedBox": roi,
                "rawSignal": [],
                "filteredSignal": [],
                "fps": fps,
            }

        valid = status.reshape(-1) == 1
        prev_xy = self._prev_pts.reshape(-1, 2)[valid]
        next_xy = next_pts.reshape(-1, 2)[valid]

        in_bounds = (
            (next_xy[:, 0] >= x0)
            & (next_xy[:, 0] <= x1)
            & (next_xy[:, 1] >= y0)
            & (next_xy[:, 1] <= y1)
        )
        prev_good = prev_xy[in_bounds]
        next_good = next_xy[in_bounds]

        if len(next_good) == 0:
            self._prev_gray = gray
            self._prev_pts = _detect_roi_points(gray, box)
            return {
                "status": "no_target",
                "statusMessage": "Titik keluar dari ROI, mendeteksi ulang...",
                "bpm": None,
                "trackedPoints": [],
                "trackedBox": roi,
                "rawSignal": [],
                "filteredSignal": [],
                "fps": fps,
            }

        # Median dy tahan terhadap outlier; dibalik agar gerak naik = positif.
        median_dy = float(np.median(next_good[:, 1] - prev_good[:, 1]))
        self._cum_y += -median_dy / float(roi_h)

        self._prev_gray = gray
        if len(next_good) < MIN_ACTIVE_POINTS:
            self._prev_pts = _detect_roi_points(gray, box)
        else:
            self._prev_pts = next_good.reshape(-1, 1, 2).astype(np.float32)

        analysis = self._analyzer.push(timestamp_ms / 1000.0, self._cum_y)
        active_pts = (
            self._format_points(self._prev_pts, width, height)
            if self._prev_pts is not None
            else []
        )

        return {
            "status": analysis.status,
            "statusMessage": analysis.status_message,
            "bpm": analysis.bpm,
            "trackedPoints": active_pts,
            "trackedBox": roi,
            "rawSignal": analysis.raw_signal,
            "filteredSignal": analysis.filtered_signal,
            "fps": fps,
        }

    @staticmethod
    def _format_points(
        pts: np.ndarray,
        width: int,
        height: int,
    ) -> list[TrackedPoint]:
        coords = pts.reshape(-1, 2)
        return [
            {"x": float(x) / width, "y": float(y) / height, "label": ""}
            for x, y in coords
        ]
