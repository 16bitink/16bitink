"""Normal maps derived from pixel art (OpenGL convention: red = right, green = up, blue = toward the viewer).

Height = a rounded pillow (distance to the sprite edge, eased) + the art's own luminance as small bumps.
Good enough for Phaser's Light2D on sprites that PixelLab did not map; the characters' and props'
PixelLab maps are used where they exist.
"""
from __future__ import annotations

import numpy as np
from PIL import Image


def distance_to_air(mask: np.ndarray, limit: int = 64) -> np.ndarray:
    """Chebyshev distance (px) from each solid pixel to the nearest empty pixel, capped at `limit`."""
    dist = np.full(mask.shape, limit, dtype=np.int32)
    reach = ~mask
    dist[reach] = 0
    for d in range(1, limit):
        grown = reach.copy()
        grown[1:] |= reach[:-1]
        grown[:-1] |= reach[1:]
        grown[:, 1:] |= reach[:, :-1]
        grown[:, :-1] |= reach[:, 1:]
        new = grown & ~reach
        if not new.any():
            break
        dist[new] = d
        reach = grown
    return dist


def box_blur(a: np.ndarray, r: int) -> np.ndarray:
    if r <= 0:
        return a
    k = 2 * r + 1
    p = np.pad(a, r, mode='edge')
    c = np.cumsum(np.cumsum(p, 0), 1)
    c = np.pad(c, ((1, 0), (1, 0)))
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)


def normal_map(img: Image.Image, round_px: int = 6, round_amt: float = 1.0, detail: float = 0.6,
               soft: int = 1, frame_w: int | None = None) -> Image.Image:
    """Normal map for an RGBA sprite (or a strip of frames `frame_w` wide, each mapped on its own)."""
    if frame_w and img.width > frame_w:
        out = Image.new('RGBA', img.size)
        for x in range(0, img.width, frame_w):
            out.paste(normal_map(img.crop((x, 0, x + frame_w, img.height)), round_px, round_amt, detail, soft), (x, 0))
        return out
    a = np.asarray(img.convert('RGBA')).astype(np.float32) / 255.0
    solid = a[..., 3] > 0
    d = distance_to_air(solid, round_px + 1).astype(np.float32)
    t = np.clip(d / max(round_px, 1), 0, 1)
    pillow = 1 - (1 - t) ** 2
    lum = a[..., 0] * 0.3 + a[..., 1] * 0.55 + a[..., 2] * 0.15
    h = round_amt * pillow * round_px * 0.5 + detail * box_blur(lum, soft) * 4
    h = np.where(solid, h, 0)
    gx = np.zeros_like(h)
    gy = np.zeros_like(h)
    gx[:, 1:-1] = (h[:, 2:] - h[:, :-2]) / 2
    gy[1:-1] = (h[2:] - h[:-2]) / 2
    n = np.stack([-gx, gy, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    rgb = ((n * 0.5 + 0.5) * 255).round().astype(np.uint8)
    alpha = np.where(solid, 255, 0).astype(np.uint8)
    return Image.fromarray(np.dstack([rgb, alpha]))
