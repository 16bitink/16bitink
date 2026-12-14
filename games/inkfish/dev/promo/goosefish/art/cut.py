"""Split the goosefish short's generated paintings into one trimmed cut-out per figure.

Inputs (art/raw/, gpt-image-2.5-sunburst, 2048x1536, quality medium, background transparent; flow
ANu79znUZJVyLAKEx3ZP, 2026-12-12; four variations each, the picked one named below, the rest kept beside it):
  hero-a.png       frame 1: a goosefish front 3/4, mouth gaping, a dovekie upright in the gape (one figure)
  poses-c.png      2x2: rest (side, on the seabed), lunge (side, steeply up, mouth open), grumpy (front, mouth shut),
                   binoculars (front, holding binoculars with its pectoral fins)
  dovekie-a.png    2x2: float (side, on the water), fly, surprised (facing left, wings up), swim (underwater, bubbles)
  fishermen-a.png  top: the gillnet boat; bottom: two fishermen hauling the net, one fisherman holding up a goosefish
Output: art/cut/<key>.png, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.

The model painted on a transparent background, so no paper keying is needed (bearfish/art/cut.py's keyer is for
cream paper). Each sheet's alpha is split into connected figures (alpha dilated a little so a lure on its thin
stalk or a trailing bubble stays with its figure), and each figure goes to the cell its centre falls in.
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
MIN_PX = 400  # specks smaller than this (in the dilated mask) are dropped
PAD = 4

# file -> list of (key, cell box as fractions x0, y0, x1, y1)
SHEETS = {
    "hero-a.png": [("gulp", (0, 0, 1, 1))],
    "poses-c.png": [
        ("rest", (0, 0, 0.5, 0.5)), ("lunge", (0.5, 0, 1, 0.5)),
        ("grumpy", (0, 0.5, 0.5, 1)), ("binoculars", (0.5, 0.5, 1, 1)),
    ],
    "dovekie-a.png": [
        ("dk-float", (0, 0, 0.5, 0.5)), ("dk-fly", (0.5, 0, 1, 0.5)),
        ("dk-surprised", (0, 0.5, 0.5, 1)), ("dk-swim", (0.5, 0.5, 1, 1)),
    ],
    "fishermen-a.png": [("boat", (0, 0, 1, 0.42)), ("haulers", (0, 0.42, 0.62, 1)), ("holder", (0.62, 0.42, 1, 1))],
}


def figures(alpha):
    """Connected patches of the (dilated) alpha mask: a list of boolean masks."""
    solid = Image.fromarray(((alpha > 24) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))
    im = solid.copy()
    out = []
    a = np.asarray(im)
    ys, xs = np.nonzero(a == 255)
    for y, x in zip(ys[::53], xs[::53]):
        if im.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(im, (int(x), int(y)), 100)
        patch = np.asarray(im) == 100
        if patch.sum() > MIN_PX:
            out.append(patch)
        im = Image.fromarray(np.where(patch, 50, np.asarray(im)).astype(np.uint8)).copy()
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, cells in SHEETS.items():
        sheet = Image.open(os.path.join(RAW, name)).convert("RGBA")
        rgba = np.asarray(sheet)
        h, w = rgba.shape[:2]
        masks = {key: np.zeros((h, w), bool) for key, _ in cells}
        for patch in figures(rgba[..., 3]):
            ys, xs = np.nonzero(patch)
            cx, cy = xs.mean() / w, ys.mean() / h
            for key, (x0, y0, x1, y1) in cells:
                if x0 <= cx < x1 and y0 <= cy < y1:
                    masks[key] |= patch
                    break
        for key, mask in masks.items():
            out = rgba.copy()
            out[..., 3] = np.where(mask, out[..., 3], 0)
            img = Image.fromarray(out)
            x0, y0, x1, y1 = img.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
            img = img.crop((max(0, x0 - PAD), max(0, y0 - PAD), min(w, x1 + PAD), min(h, y1 + PAD)))
            img.save(os.path.join(OUT, key + ".png"))
            print(key, img.size)


if __name__ == "__main__":
    main()
