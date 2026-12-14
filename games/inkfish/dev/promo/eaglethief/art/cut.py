"""Cut the bald eagle, the osprey and the fish out of their generated sheets (a flat-background variant of bearfish/art/cut.py's keyer).

Inputs (art/raw/, gpt-image-2.5-sunburst, 1280x720, flat grey #c9cdd1 background so the white heads key cleanly):
- duel-c.png (the picked one of four variations a-d): left, a bald eagle in flight facing right, wings up, a silver
  mullet in its talons; right, an osprey in flight facing left, beak wide open, empty talons.
- poses-b.png (the picked one of two, a-b): top left an osprey carrying a fish, facing right; top right a bald eagle
  swooping, talons thrown forward and open; bottom left a bald eagle perched on a branch; bottom right a lone fish.
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")

# The sheets' background is one flat grey (within 2 of its median everywhere), but the birds' shaded white plumage
# comes within ~7 of it, which bearfish/art/cut.py's keyer (thresholds 10..30, a blur, enclosed patches) eats into.
# So the background here is a flood fill from the box's border over pixels within FLOOD of the grey, and only a thin
# band (BAND px) along it gets a soft alpha ramp, with the grey un-blended from those edge pixels.
FLOOD = 4.0
RAMP = (3.0, 28.0)
BAND = 2


def flood_from_border(mask):
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    h, w = mask.shape
    seeds = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    for x, y in seeds:
        if im.getpixel((x, y)) == 255:
            ImageDraw.floodfill(im, (x, y), 128)
    return np.asarray(im) == 128


def cut(im, pad=4):
    rgb = np.asarray(im).astype(np.float32)
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[:2].reshape(-1, 3), rgb[-2:].reshape(-1, 3), rgb[:, :2].reshape(-1, 3), rgb[:, -2:].reshape(-1, 3)])
    grey = np.median(border, axis=0)
    dist = np.sqrt(((rgb - grey) ** 2).sum(axis=2)) / 1.732
    bg = flood_from_border(dist < FLOOD)
    near = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * BAND + 1))) > 0
    ramp = np.clip((dist - RAMP[0]) / (RAMP[1] - RAMP[0]), 0, 1)
    alpha = np.where(bg, 0.0, np.where(near, np.maximum(ramp, 0.0), 1.0))
    a = np.maximum(alpha, 0.15)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - grey * (1 - a)) / a, 0, 255), rgb)
    out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8))
    x0, y0, x1, y1 = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    return out.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))


# key: (sheet, box in sheet px). Each box holds one item with background all round, its middle on the item.
CELLS = {
    "eagle-fish": ("duel-c.png", (30, 0, 630, 670)),
    "osprey-cry": ("duel-c.png", (760, 30, 1280, 620)),
    "osprey-fish": ("poses-b.png", (120, 0, 530, 335)),
    "eagle-reach": ("poses-b.png", (660, 0, 1180, 350)),
    "eagle-perch": ("poses-b.png", (200, 330, 530, 720)),
    "fish": ("poses-b.png", (690, 405, 1160, 650)),
}


def main():
    os.makedirs(OUT, exist_ok=True)
    sheets = {}
    for key, (name, box) in CELLS.items():
        sheet = sheets.setdefault(name, Image.open(os.path.join(RAW, name)).convert("RGB"))
        out = cut(sheet.crop(box))
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size)


if __name__ == "__main__":
    main()
