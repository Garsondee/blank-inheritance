"""Straight lines in a painting (OpenCV's line segment detector), on the processor."""

import cv2
import numpy as np


def segments(img_bgr, min_len_frac=0.022):
    """Line segments (N x 4: x1, y1, x2, y2 in painting pixels), at least `min_len_frac` of the width long."""
    h, w = img_bgr.shape[:2]
    gray = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2GRAY)
    gray = cv2.GaussianBlur(gray, (3, 3), 0)
    lsd = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD)
    found = lsd.detect(gray)[0]
    if found is None:
        return np.zeros((0, 4))
    segs = found.reshape(-1, 4).astype(float)
    L = np.hypot(segs[:, 2] - segs[:, 0], segs[:, 3] - segs[:, 1])
    return segs[L >= min_len_frac * w]
