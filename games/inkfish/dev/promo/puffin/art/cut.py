"""Cut the painted arms (sleeve, hand, two full glasses each) out of their generated sheet (bearfish/art/cut.py's keyer).

Input: art/raw/hands-b.png (gpt-image-2.5-sunburst, 2048x1536, medium; the picked one of four variations a-d):
left half a hand holding lemonade + pink berry, right half a hand holding cola + orange, both rising from the bottom edge.
Output: art/cut/arm-left.png and arm-right.png, transparent, trimmed, the sleeve run on down past the sheet's bottom
edge (EXTEND rows) along its own slant so the short can draw it off the bottom of the frame.
Run: python3 cut.py (from this folder). Needs Pillow + numpy.

The empty glass above each drink is the paper's colour (tinted only a little), so in a band over the four rims
(RIMS, sheet px) near-paper pixels are made mostly clear: the cafe shows through the glass there. The pale
lemonade sits too close to the paper to key anything enclosed below the rims.
"""
import importlib.util
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
KEYS = ["arm-left", "arm-right"]
LO_HI = (10, 34, 0)
EXTEND = 1300  # rows of sleeve added below the sheet's edge

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)
# Per half: the band (x0, y0, x1, y1) from the glasses' top rims down to the drinks' surfaces.
RIMS = [(255, 100, 800, 182), (1200 - 1024, 100, 1760 - 1024, 182)]


def extend_sleeve(im, rows):
    """Run the sleeve on below the bottom edge: each new row is the bottom row, shifted along the sleeve's slant."""
    a = np.asarray(im).copy()
    h = a.shape[0]
    alpha = a[..., 3] > 128

    def centre(y):
        xs = np.nonzero(alpha[y])[0]
        return (xs[0] + xs[-1]) / 2

    y0, y1 = h - 260, h - 20
    slope = (centre(y1) - centre(y0)) / (y1 - y0)  # px across per px down
    base = a[y1]
    pad = int(abs(slope) * rows) + 4
    w = a.shape[1] + pad
    left = pad if slope < 0 else 0
    out = np.zeros((y1 + 1 + rows, w, 4), np.uint8)
    out[: y1 + 1, left: left + a.shape[1]] = a[: y1 + 1]
    for k in range(1, rows + 1):
        x = left + int(round(slope * k))  # stays within 0 .. pad by the choice of `left`
        out[y1 + k, x: x + a.shape[1]] = base
    return Image.fromarray(out), left


def trim_fringe(im, size=5):
    """Pull the edge in by size // 2 px: the sheet has a pale line just outside the dark outline, a cream halo on
    the dark cafe. (The keyer's own erode also fades pale pixels near the edge, which would eat the skin.)"""
    a = np.asarray(im).copy()
    alpha = Image.fromarray(a[..., 3])
    shrunk = alpha.filter(ImageFilter.MinFilter(size)).filter(ImageFilter.GaussianBlur(0.7))
    a[..., 3] = np.minimum(a[..., 3], np.asarray(shrunk))
    return Image.fromarray(a)


def clear_rims(cut, cell, band):
    """Near-paper pixels in the rims' band go mostly clear (a faint cream tint stays, like glass)."""
    a = np.asarray(cut).astype(np.float32).copy()
    rgb = np.asarray(cell).astype(np.float32)
    paper = np.median(rgb[:3].reshape(-1, 3), axis=0)
    dist = np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732
    x0, y0, x1, y1 = band
    keep = 0.22 + 0.78 * np.clip((dist[y0:y1, x0:x1] - 12) / 10, 0, 1)
    a[y0:y1, x0:x1, 3] = np.minimum(a[y0:y1, x0:x1, 3], keep * 255)
    return Image.fromarray(a.astype(np.uint8))


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.open(os.path.join(RAW, "hands-b.png")).convert("RGB")
    half = sheet.width // 2
    for i, key in enumerate(KEYS):
        cell = sheet.crop((i * half, 0, (i + 1) * half, sheet.height))
        full = clear_rims(trim_fringe(keyer.cut(cell, *LO_HI, pad=10_000)), cell, RIMS[i])  # pad: keep the cell's own frame
        out, left = extend_sleeve(full.crop(full.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()), EXTEND)
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size, "shifted", left)


if __name__ == "__main__":
    main()
