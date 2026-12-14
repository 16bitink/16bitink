"""Cut the snapping-turtle short's painted cast out of its generated sheets (bearfish/art/cut.py's keyer).

Inputs (art/raw/), all gpt-image-2.5-sunburst, 2K, on cream paper, generated 2026-12-12 in one ElevenLabs flow
(four variations per prompt; the picks below, the rest kept for reference):
  hero-B0O48y.png  2048x1152: the same alligator snapping turtle face-on, jaws wide open (left) and snapped shut (right)
  cast-MfWa3K.png  2048x1152: the turtle side-on, a man (hands on hips; amazed), two bluegills, a platform scale
  bg-gKCDwx.png    1152x2048: the murky river bottom (no keying, just re-saved as JPEG)
Output: art/cut/<key>.png (transparent, trimmed) and art/cut/river.jpg.  Run: python3 cut.py (from this folder).
Needs Pillow, numpy and OpenCV (cv2, for the inpaint).

The cream paper is keyed by flood fill from the sheet's border over pixels near the paper colour, so pale skin
inside the outline stays; a soft alpha ramp keeps the watercolour edge, and the paper is un-blended from it so no
cream halo shows over the dark river. Figures are split by connected components and each goes to the box its
centre falls in. The painted lure on the open turtle's tongue is inpainted away: the short draws its own, wriggling.
"""
from __future__ import annotations

import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
LO, HI = 10, 32  # distance from the paper colour: <=LO background, >=HI solid
HOLE_PX = {"hero": 900, "cast": 4000}  # enclosed paper bigger than this is background (the tail's loop, under the arms)
PAD = 6
ERODE = 5  # px window

# Sheet px boxes: a figure goes to the box holding its centre.
HERO_BOXES = {"hero-open": (0, 0, 1024, 1152), "hero-shut": (1024, 0, 2048, 1152)}
CAST_BOXES = {
    "turtle-side": (0, 60, 1070, 560),
    "man-hips": (1070, 0, 1480, 580),
    "man-wow": (1480, 0, 2048, 580),
    "fish-swim": (0, 580, 720, 1152),
    "fish-nibble": (720, 580, 1420, 1152),
    "scale": (1420, 560, 2048, 1152),
}
# The painted lure (sheet px): a forked worm, traced as a thick polyline (stem up from the beak's tip, two arms),
# inpainted from the tongue round it.
LURE_STROKES = (((347, 757), (349, 728), (344, 706), (330, 686), (322, 672)), ((349, 728), (356, 706), (368, 688), (379, 674)))
LURE_WIDTH = 20
LURE_PATCH_DX = 64  # px: where the borrowed tongue texture comes from


def _flood(mask: np.ndarray, seeds: list[tuple[int, int]]) -> np.ndarray:
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    for x, y in seeds:
        if im.getpixel((x, y)) == 255:
            ImageDraw.floodfill(im, (x, y), 128)
    return np.asarray(im) == 128


def key(sheet: Image.Image, hole_px: int) -> tuple[np.ndarray, np.ndarray]:
    """(rgb un-blended from the paper, alpha 0..1) for the whole sheet."""
    rgb = np.asarray(sheet.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3), rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    raw = (np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732).clip(0, 255).astype(np.uint8)
    dist = np.asarray(Image.fromarray(raw).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    step = 7
    seeds = [(x, 0) for x in range(0, w, step)] + [(x, h - 1) for x in range(0, w, step)]
    seeds += [(0, y) for y in range(0, h, step)] + [(w - 1, y) for y in range(0, h, step)]
    bg = _flood(dist < HI, seeds)
    # enclosed paper (between an arm and the body): big patches close to the paper colour
    n, labels, stats, _ = cv2.connectedComponentsWithStats(((dist < HI - 8) & ~bg).astype(np.uint8), connectivity=4)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > hole_px:
            bg |= labels == i
    alpha = np.where(bg, np.clip((dist - LO) / (HI - LO), 0, 1), 1.0)
    a = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - a)) / a, 0, 255), rgb)
    return rgb, alpha


def split(rgb: np.ndarray, alpha: np.ndarray, boxes: dict[str, tuple[int, int, int, int]]) -> dict[str, tuple[Image.Image, tuple[int, int]]]:
    """Each box's figure, trimmed, with its top-left corner in sheet px."""
    solid = (alpha > 0.05).astype(np.uint8)
    bridged = cv2.dilate(solid, np.ones((9, 9), np.uint8))
    n, labels, stats, cents = cv2.connectedComponentsWithStats(bridged, connectivity=8)
    owner = {k: np.zeros(alpha.shape, bool) for k in boxes}
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 600:
            continue  # a stray speck
        cx, cy = cents[i]
        for k, (x0, y0, x1, y1) in boxes.items():
            if x0 <= cx < x1 and y0 <= cy < y1:
                owner[k] |= labels == i
    out = {}
    h, w = alpha.shape
    for k, mask in owner.items():
        a = alpha * mask
        # pull the edge in past the generator's 1-2 px light halo round every outline
        shrunk = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(ERODE))).astype(np.float32) / 255
        a = np.minimum(a, np.asarray(Image.fromarray((shrunk * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255)
        ys, xs = np.nonzero(a > 0.05)
        x0, y0 = max(0, xs.min() - PAD), max(0, ys.min() - PAD)
        x1, y1 = min(w, xs.max() + PAD + 1), min(h, ys.max() + PAD + 1)
        im = Image.fromarray(np.dstack([rgb, a * 255])[y0:y1, x0:x1].astype(np.uint8))
        out[k] = (im, (int(x0), int(y0)))
    return out


def erase_lure(sheet: Image.Image) -> Image.Image:
    """Paint the painted lure out (the short's own wriggling one replaces it): the tongue's texture from beside it
    (LURE_PATCH_DX px to the right, then to the left) is laid over it through a feathered mask, matched to the
    surrounding colour, and the seam softened with a light inpaint."""
    rgb = np.asarray(sheet.convert("RGB")).astype(np.float32)
    mask = np.zeros(rgb.shape[:2], np.uint8)
    for stroke in LURE_STROKES:
        cv2.polylines(mask, [np.array(stroke, np.int32)], False, 255, LURE_WIDTH, cv2.LINE_AA)
    feather = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 4)[..., None]
    feather = np.clip(feather * 1.6, 0, 1)
    out = rgb.copy()
    for dx, weight in ((LURE_PATCH_DX, 0.6), (-LURE_PATCH_DX, 0.4)):
        src = np.roll(rgb, -dx, axis=1)
        ring = (cv2.dilate(mask, np.ones((15, 15), np.uint8)) > 0) & (mask == 0)
        gain = rgb[ring].mean(axis=0) / np.maximum(src[ring].mean(axis=0), 1)
        out = out * (1 - feather * weight) + np.clip(src * gain, 0, 255) * feather * weight
    patched = Image.fromarray(out.clip(0, 255).astype(np.uint8))
    return patched


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    hero = erase_lure(Image.open(os.path.join(RAW, "hero-B0O48y.png")))
    cast = Image.open(os.path.join(RAW, "cast-MfWa3K.png"))
    for name, sheet, boxes in (("hero", hero, HERO_BOXES), ("cast", cast, CAST_BOXES)):
        rgb, alpha = key(sheet, HOLE_PX[name])
        for k, (im, (x0, y0)) in split(rgb, alpha, boxes).items():
            im.save(os.path.join(OUT, k + ".png"))
            print(f"{k}.png {im.size} at sheet ({x0}, {y0})")
    Image.open(os.path.join(RAW, "bg-gKCDwx.png")).convert("RGB").save(os.path.join(OUT, "river.jpg"), quality=90)
    print("river.jpg")


if __name__ == "__main__":
    main()
