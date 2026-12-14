"""Cut the couple, the hand, the hens, the nest box and the vet out of their generated 4x2 sheet (bearfish/art/cut.py's keyer).

Input: art/raw/sheet-a.png (ElevenLabs gpt-image-2.5-sunburst, 1280x720, 1K high; the picked one of four variations a-d,
flow 2W6naEVaaRtSocboOF6s). Lanczos 2x here (no paid upscale) before keying.
Row 1: the couple (waist-up, she holds two golf balls), her hand reaching down with one golf ball, the hen looking
down, the hen sitting. Row 2: the vet with four golf balls in a steel dish, the hen startled, the nest box, the hen
walking.
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
KEYS = ["couple", "hand", "hen-look", "hen-sit", "vet", "hen-startle", "nestbox", "hen-walk"]
LO_HI = (10, 32, 0)
# Enclosed paper bigger than this (cell px) is background too: between the couple's arms. The golf balls are near
# the paper's colour, so cells holding them keep enclosed paper smaller than a ball's patch ×4.
HOLES = {"couple": 2500, "hand": 10 ** 9, "vet": 10 ** 9, "nestbox": 10 ** 9}

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "..", "..", "..", "inkfish", "dev", "promo", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)


EXTEND_UP = 700  # rows of sleeve added above the hand's top edge, so the short can run it off the top of the frame


def extend_up(im, rows):
    """Run the sleeve on above the top edge: each new row is the top row, shifted along the sleeve's slant."""
    a = np.asarray(im).copy()
    alpha = a[..., 3] > 128

    def centre(y):
        xs = np.nonzero(alpha[y])[0]
        return (xs[0] + xs[-1]) / 2

    y0, y1 = 14, 120
    slope = (centre(y0) - centre(y1)) / (y1 - y0)  # px across per px up
    base = a[y0]
    pad = int(abs(slope) * rows) + 4
    w = a.shape[1] + pad
    left = pad if slope < 0 else 0
    out = np.zeros((a.shape[0] - y0 + rows, w, 4), np.uint8)
    out[rows:, left: left + a.shape[1]] = a[y0:]
    for k in range(1, rows + 1):
        x = left + int(round(slope * k))
        out[rows - k, x: x + a.shape[1]] = base
    return Image.fromarray(out)


HAND_BALL = (535, 1140, 44)  # the ball in hand.png after extend_up: centre x, y and radius (px)


def empty_hand(im):
    """The hand without its ball: the ball's white and grey pixels inside its circle made clear (the skin, warm and
    saturated, stays), for the hand rising empty after setting a ball down."""
    a = np.asarray(im).copy()
    h, w = a.shape[:2]
    cx, cy, r = HAND_BALL
    yy, xx = np.mgrid[0:h, 0:w]
    inside = (xx - cx) ** 2 + (yy - cy) ** 2 <= (r + 7) ** 2
    rgb = a[..., :3].astype(int)
    grey = (rgb.max(-1) - rgb.min(-1)) < 30
    a[..., 3] = np.where(inside & grey, 0, a[..., 3])
    return Image.fromarray(a)


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.open(os.path.join(RAW, "sheet-a.png")).convert("RGB")
    sheet = sheet.resize((sheet.width * 2, sheet.height * 2), Image.LANCZOS)
    cw, ch = sheet.width / 4, sheet.height / 2
    default_hole = keyer.HOLE_PX
    for i, key in enumerate(KEYS):
        r, c = divmod(i, 4)
        cell = sheet.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        keyer.HOLE_PX = HOLES.get(key, default_hole)
        out = keyer.cut(cell, *LO_HI)
        if key == "hand":
            out = extend_up(out, EXTEND_UP)
            empty_hand(out).save(os.path.join(OUT, "hand-empty.png"))
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size)


if __name__ == "__main__":
    main()
