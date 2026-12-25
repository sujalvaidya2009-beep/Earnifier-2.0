"""Phase 3 — Image quality, leaf heuristic, and rejection checks for Disease Detection.

IMPORTANT: Automatic rejection checks reduce garbage inputs (blurry photos,
screenshots, non-leaf images) but CAN STILL FAIL on edge cases such as green
walls, grass, or heavily shadowed leaves.
"""

from __future__ import annotations

import io
from dataclasses import dataclass

import numpy as np
from PIL import Image

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
MIN_DIMENSION = 128
BLUR_VARIANCE_THRESHOLD = 45.0
MIN_PLANT_COLOR_RATIO = 0.12
CONFIDENCE_THRESHOLD = 0.65


@dataclass(frozen=True)
class ImageQualityResult:
    ok: bool
    status: str  # accepted | rejected_blurry | rejected_non_leaf | rejected_invalid
    reason: str
    sharpness_score: float
    plant_color_ratio: float
    width: int
    height: int


def _laplacian_variance(gray: np.ndarray) -> float:
    """Estimate image sharpness using a pure NumPy 2D Laplacian kernel."""
    if gray.shape[0] < 3 or gray.shape[1] < 3:
        return 0.0
    lap = (
        -4.0 * gray[1:-1, 1:-1]
        + gray[:-2, 1:-1]
        + gray[2:, 1:-1]
        + gray[1:-1, :-2]
        + gray[1:-1, 2:]
    )
    return float(np.var(lap))


def _plant_color_ratio(rgb: np.ndarray) -> float:
    """Estimate fraction of pixels resembling green/yellow/brown leaf foliage."""
    arr = rgb.astype(np.float32) / 255.0
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]
    green_leaf = (g > r * 1.04) & (g > b * 1.08) & (g > 0.16)
    yellow_brown_lesion = (r > 0.25) & (g > 0.20) & (b < 0.35) & (r >= b * 1.25)
    return float(np.mean(green_leaf | yellow_brown_lesion))


def validate_leaf_image(image_bytes: bytes, content_type: str | None) -> ImageQualityResult:
    """Run type, size, blur, and basic foliage checks before model inference."""
    if not content_type or content_type.lower() not in ALLOWED_IMAGE_TYPES:
        return ImageQualityResult(
            ok=False,
            status="rejected_invalid",
            reason="Unsupported file type. Upload a JPEG, PNG, or WebP image.",
            sharpness_score=0.0,
            plant_color_ratio=0.0,
            width=0,
            height=0,
        )

    if len(image_bytes) == 0 or len(image_bytes) > MAX_IMAGE_BYTES:
        return ImageQualityResult(
            ok=False,
            status="rejected_invalid",
            reason="Image must be non-empty and under 5 MB.",
            sharpness_score=0.0,
            plant_color_ratio=0.0,
            width=0,
            height=0,
        )

    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except Exception:
        return ImageQualityResult(
            ok=False,
            status="rejected_invalid",
            reason="Could not decode image file.",
            sharpness_score=0.0,
            plant_color_ratio=0.0,
            width=0,
            height=0,
        )

    width, height = img.size
    if width < MIN_DIMENSION or height < MIN_DIMENSION:
        return ImageQualityResult(
            ok=False,
            status="rejected_invalid",
            reason=f"Image is too small ({width}x{height}). Minimum size is {MIN_DIMENSION}x{MIN_DIMENSION}px.",
            sharpness_score=0.0,
            plant_color_ratio=0.0,
            width=width,
            height=height,
        )

    # Resize down for fast, consistent scoring
    sample = img.copy()
    sample.thumbnail((320, 320))
    rgb = np.asarray(sample)
    gray = np.dot(rgb[:, :, :3].astype(np.float32), [0.299, 0.587, 0.114])

    sharpness = _laplacian_variance(gray)
    plant_ratio = _plant_color_ratio(rgb)

    if sharpness < BLUR_VARIANCE_THRESHOLD:
        return ImageQualityResult(
            ok=False,
            status="rejected_blurry",
            reason=(
                "Image appears blurry or out of focus. Hold the camera steady in bright daylight "
                "and try again."
            ),
            sharpness_score=round(sharpness, 2),
            plant_color_ratio=round(plant_ratio, 3),
            width=width,
            height=height,
        )

    if plant_ratio < MIN_PLANT_COLOR_RATIO:
        return ImageQualityResult(
            ok=False,
            status="rejected_non_leaf",
            reason=(
                "Image does not appear to contain enough leaf/foliage colors. "
                "Please capture a clear close-up of a single crop leaf."
            ),
            sharpness_score=round(sharpness, 2),
            plant_color_ratio=round(plant_ratio, 3),
            width=width,
            height=height,
        )

    return ImageQualityResult(
        ok=True,
        status="accepted",
        reason="Quality checks passed.",
        sharpness_score=round(sharpness, 2),
        plant_color_ratio=round(plant_ratio, 3),
        width=width,
        height=height,
    )
