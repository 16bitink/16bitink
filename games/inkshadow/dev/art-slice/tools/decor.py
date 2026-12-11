"""Small surface detail on the built level: moss hanging off ledge lips and undersides, and cracks.

Colours come from the generated tileset (its moss cap and its rock), so the detail stays in the
tileset's palette; only the placement is procedural. Works in place on an RGBA numpy array.
"""
from __future__ import annotations

import random

import numpy as np


def moss_ramp(tiles_rgba: np.ndarray) -> list[np.ndarray]:
    """Dark-to-light moss colours: the greenest opaque pixels of the tileset, sorted by brightness."""
    px = tiles_rgba[tiles_rgba[..., 3] > 0][:, :3].astype(np.int32)
    green = px[(px[:, 1] > px[:, 0] + 12) & (px[:, 2] > px[:, 0] + 12)]
    if len(green) < 8:
        return [np.array(c) for c in ([18, 44, 40], [30, 78, 64], [52, 118, 92], [92, 160, 120])]
    lum = green @ np.array([3, 6, 1])
    order = green[np.argsort(lum)]
    return [order[int(q * (len(order) - 1))] for q in (0.08, 0.25, 0.5, 0.75)]


def _edges(solid: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    above_air = np.zeros_like(solid)
    above_air[1:] = ~solid[:-1]
    below_air = np.zeros_like(solid)
    below_air[:-1] = ~solid[1:]
    return solid & above_air, solid & below_air


def hang_moss(a: np.ndarray, ramp: list[np.ndarray], seed: int = 7) -> None:
    """Strands of moss under every overhang (rock with air below) and short tufts over lips."""
    rnd = random.Random(seed)
    solid = a[..., 3] > 0
    tops, bottoms = _edges(solid)
    H, W = solid.shape
    ys, xs = np.nonzero(bottoms)
    for y, x in zip(ys, xs):
        if rnd.random() > 0.09:
            continue
        length = int(rnd.triangular(3, 22, 6))
        width = 2 if rnd.random() < 0.35 else 1
        for i in range(length):
            yy = y + 1 + i
            if yy >= H or solid[yy, x]:
                break
            t = i / max(length - 1, 1)
            c = ramp[min(3, int((1 - t) * 1.6 + (1 if i % 3 == 0 else 0)))]
            for dx in range(width):
                xx = x + dx
                if 0 <= xx < W and not solid[yy, xx]:
                    a[yy, xx, :3] = c
                    a[yy, xx, 3] = 255
    # tufts on ledge tops: 1-3 px of the lightest moss breaking the flat cap line
    ys, xs = np.nonzero(tops)
    for y, x in zip(ys, xs):
        if rnd.random() > 0.14 or y < 2:
            continue
        h = rnd.choice((1, 1, 2, 3))
        for i in range(1, h + 1):
            a[y - i, x, :3] = ramp[3 if i == h else 2]
            a[y - i, x, 3] = 255


def cracks(a: np.ndarray, dist: np.ndarray, count: int = 70, seed: int = 11) -> None:
    """Dark random-walk cracks in rock faces near the surface, each with a lit lower lip."""
    rnd = random.Random(seed)
    H, W = dist.shape
    cand = np.argwhere((dist > 6) & (dist < 30))
    if len(cand) == 0:
        return
    for _ in range(count):
        y, x = cand[rnd.randrange(len(cand))]
        dx = rnd.choice((-1, 1))
        for _step in range(rnd.randint(6, 18)):
            if not (0 < y < H - 1 and 0 < x < W - 1) or dist[y, x] < 3:
                break
            a[y, x, :3] = (a[y, x, :3] * 0.35).astype(a.dtype)
            below = a[y + 1, x, :3].astype(np.int32)
            a[y + 1, x, :3] = np.clip(below * 1.25 + 6, 0, 255).astype(a.dtype)
            x += dx if rnd.random() < 0.7 else 0
            y += rnd.choice((-1, 0, 1, 1))
