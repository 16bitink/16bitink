"""Cut the whalethroat cast out of its generated sheets (orcahunt/art/cut.py's keyer, bearfish's method).

Inputs (art/raw/, gpt-image-2.5-sunburst, 2K 16:9 = 2048x1152, cream paper, flow ICYrJnifeHO3qEN4drHx):
  lunge-4.png   the blue whale lunging, mouth open, throat pouch ballooned (variation 4 of 4: the widest gape)
  whales-3.png  row 1 the sperm whale, mouth open; row 2 the blue whale, mouth shut (variation 3 of 4)
  divers-3.png, divers-1.png  4x2 sheets: six people, then the stuck diver, the praying diver, a krill, a pointing hand
Output: art/cut/<id>.png, transparent, trimmed.  Run: python3 cut.py (from this folder).  Needs Pillow + numpy.

The cream paper is keyed by flood-fill from the sheet border over pixels near the paper colour (sampled at the
sheet's edges), so pale throat pleats and the krill's shell inside the ink outline stay; a soft alpha ramp keeps the
watercolour edge and the paper is un-blended from it so no cream halo shows over blue water. The paintings don't
always sit square in their cells, so the whole sheet is keyed once, split into connected figures, and each figure
goes to the cell its centre falls in.
"""
from __future__ import annotations

import os
from typing import NamedTuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")


class Sheet(NamedTuple):
    file: str
    cols: int
    rows: int
    ids: tuple[str | None, ...]  # row-major; None = cell not used


SHEETS = (
    Sheet("lunge-4.png", 1, 1, ("lunge",)),
    Sheet("whales-3.png", 1, 2, ("sperm", "blueShut")),
    Sheet("divers-3.png", 4, 2, ("orange", "blue", "snorkel", "teal", "stuck", "pray", "krill", "hand")),
    Sheet("divers-1.png", 4, 2, ("orange2", "blue2", "snorkel2", "teal2", "stuck2", "pray2", None, None)),
)
LO, HI = 14, 34  # distance from the paper colour: <=LO background, >=HI solid
CHROMA_WEIGHT = 2.0
FRINGE = 7  # px window: how far past the flooded paper the unblurred key reaches
HOLE_DIST = 7  # an enclosed hole must be this close to the paper
HOLE_FRAC = 0.004  # an enclosed patch of paper bigger than this share of the sheet is background (between arm and body)
MIN_FIG_FRAC = 0.02  # a figure smaller than this share of its cell's biggest figure is a stray speck
PAD = 6


def _paper(rgb: np.ndarray) -> np.ndarray:
    border = np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3), rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)])
    return np.median(border, axis=0)


def _dist(rgb: np.ndarray, paper: np.ndarray) -> np.ndarray:
    """Distance from the paper colour; the paper is warm, so a cool white (the throat pleats) counts as far."""
    euclid = np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732
    warmth = np.abs((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]))
    coolness = np.clip((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]), 0, None)
    d = np.maximum(euclid, CHROMA_WEIGHT * coolness)
    halo = (rgb.sum(axis=2) > paper.sum() - 6) & (warmth < 8)
    return np.where(halo, 0, d).clip(0, 255).astype(np.float32)


def _blur(d: np.ndarray) -> np.ndarray:
    return np.asarray(Image.fromarray(d.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)


def _components(mask: np.ndarray, stride: int = 23) -> list[np.ndarray]:
    """4-connected patches of `mask` (repeated flood fill from a sparse lattice of seeds)."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    out: list[np.ndarray] = []
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys[::stride], xs[::stride]):
        if im.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(im, (int(x), int(y)), 100)
        arr = np.asarray(im)
        patch = arr == 100
        out.append(patch)
        im = Image.fromarray(np.where(patch, 50, arr).astype(np.uint8)).copy()
    return out


def key_sheet(sheet: Image.Image) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Returns (rgb un-blended from the paper, alpha 0..1, solid figure mask)."""
    rgb = np.asarray(sheet.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    paper = _paper(rgb)
    raw = _dist(rgb, paper)
    dist = _blur(raw)
    border = np.zeros((h, w), bool)
    border[[0, -1], :] = True
    border[:, [0, -1]] = True
    cand = dist < HI
    im = Image.fromarray((cand * 255).astype(np.uint8)).copy()
    for y, x in zip(*np.nonzero(border & cand)):
        if im.getpixel((int(x), int(y))) == 255:
            ImageDraw.floodfill(im, (int(x), int(y)), 128)
    bg = np.asarray(im) == 128
    for p in _components((dist < HOLE_DIST) & ~bg, stride=41):
        if p.sum() > HOLE_FRAC * h * w:
            bg |= p
    fringe = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(FRINGE))) > 0
    alpha = np.where(bg, np.clip((dist - LO) / (HI - LO), 0, 1), 1.0)
    warmth = np.abs((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]))
    light = (rgb.sum(axis=2) > paper.sum() - 10) & (warmth < 22)
    alpha = np.where(fringe, np.minimum(alpha, np.where(light, 0.0, np.clip((raw - LO) / (HI - LO), 0, 1))), alpha)
    alpha = np.where(bg & light, 0.0, alpha)
    a = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - a)) / a, 0, 255), rgb)
    solid = Image.fromarray(((alpha > 0.05) * 255).astype(np.uint8))
    bridged = np.asarray(solid.filter(ImageFilter.MaxFilter(9))) > 0
    return rgb, alpha, bridged


def cut_sheet(spec: Sheet) -> None:
    sheet = Image.open(os.path.join(RAW, spec.file)).convert("RGB")
    rgb, alpha, bridged = key_sheet(sheet)
    h, w = alpha.shape
    figures: dict[int, list[np.ndarray]] = {}
    for comp in _components(bridged):
        ys, xs = np.nonzero(comp)
        row = int(min(spec.rows - 1, ys.mean() // (h / spec.rows)))
        col = int(min(spec.cols - 1, xs.mean() // (w / spec.cols)))
        figures.setdefault(row * spec.cols + col, []).append(comp)
    for cell, key in enumerate(spec.ids):
        if key is None:
            continue
        comps = figures.get(cell, [])
        if not comps:
            raise SystemExit(f"{spec.file}: nothing found in cell {cell} ({key})")
        biggest = max(c.sum() for c in comps)
        mask = np.zeros((h, w), bool)
        for c in comps:
            if c.sum() >= MIN_FIG_FRAC * biggest:
                mask |= c
        a = alpha * mask
        out = Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))
        x0, y0, x1, y1 = Image.fromarray(((a > 0.05) * 255).astype(np.uint8)).getbbox()
        out = out.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(w, x1 + PAD), min(h, y1 + PAD)))
        out.save(os.path.join(OUT, key + ".png"))
        print(f"{key:12s} {out.size}")


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for spec in SHEETS:
        cut_sheet(spec)


if __name__ == "__main__":
    main()
