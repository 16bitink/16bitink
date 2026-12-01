"""Cut the painted warthog's parts out of its generated sheet (inkfish bearfish/art/cut.py's keyer, as eelhorses does).

Input: art/raw/hog-b.png (gpt-image-2.5-sunburst, 2048x1360, medium, the picked one of two variations; hog-a.png the other):
top right the warthog lying on its belly content; bottom row the body with head and mane but no legs or tail, the near and
far forelegs, the near and far hind legs, and the tail. Each item sits in its own box with cream paper all round it.
Also art/raw/mon-a.png (same model and settings, the picked one of two; mon-b.png the other): six banded mongoose poses,
trotting, standing, picking (snout down), chewing (mouth shut and just open) and looking at us.
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os
import sys
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
KEYER = os.path.join(HERE, "..", "..", "..", "..", "..", "inkfish", "dev", "promo", "bearfish", "art", "cut.py")
LO_HI = (10, 34, 3)  # distance from the paper colour: <=lo background, >=hi solid; erode 3 drops the cream fringe

_spec = importlib.util.spec_from_file_location("keyer", KEYER)
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)

# key: (sheet, box x0, y0, x1, y1) in sheet pixels
HOG = {
    "hog-lie": ("hog-b.png", (1095, 225, 2045, 745)),
    "hog-body": ("hog-b.png", (10, 755, 950, 1240)),
    "hog-fore-near": ("hog-b.png", (965, 870, 1135, 1300)),
    "hog-fore-far": ("hog-b.png", (1170, 870, 1335, 1300)),
    "hog-hind-near": ("hog-b.png", (1360, 870, 1565, 1300)),
    "hog-hind-far": ("hog-b.png", (1615, 870, 1800, 1300)),
    "hog-tail": ("hog-b.png", (1840, 840, 2020, 1290)),
}

# The banded mongoose, mon-a.png (the picked one of two; mon-b.png the other): two rows of three poses, side on, facing right.
MON = {
    "mon-trot": ("mon-a.png", (20, 190, 745, 610)),
    "mon-stand": ("mon-a.png", (700, 190, 1360, 610)),
    "mon-pick": ("mon-a.png", (1350, 190, 2040, 610)),
    "mon-chew": ("mon-a.png", (20, 730, 720, 1180)),
    "mon-chew-open": ("mon-a.png", (690, 730, 1370, 1180)),
    "mon-look": ("mon-a.png", (1350, 730, 2040, 1180)),
}


def main(table):
    os.makedirs(OUT, exist_ok=True)
    for key, (sheet, box) in table.items():
        cell = Image.open(os.path.join(RAW, sheet)).convert("RGB").crop(box)
        out = keyer.cut(cell, *LO_HI)
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size)


if __name__ == "__main__":
    main({**HOG, **MON})
