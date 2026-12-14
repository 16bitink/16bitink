"""Cut the painted whale, ship, boats, first mate, Melville and the books out of their generated sheets.

Inputs (art/raw/, gpt-image-2.5-sunburst, 1280x720, high; the picked one of four variations a-d each, 2026-12-12):
- whale-b.png: the sperm whale, already on a transparent background (the model's own alpha): side view swimming,
  side view ramming (head up), front three-quarter charging, diving flukes. Cut by connected alpha.
- ship-b.png (cream paper): the whaleship intact (bow left), the same ship smashed and heeled bow-down, a whaleboat
  rowed by six, the same boat drifting under a patched sail.
- people-c.png (cream paper): the first mate writing by lamplight, Herman Melville (portrait bust), the 1851
  "MOBY-DICK" book, an open journal with a whale-and-ship sketch.
The paper is keyed with bearfish/art/cut.py's keyer (flood from the crop's border over near-paper pixels).
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
LO_HI = (6, 16, 0)  # tight: the sails and the journal pages are only ~25 from the paper, so enclosed patches under 8 are paper

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)
# Paper caught between ropes and spars is small: any flat paper-coloured patch over this (scaled to the crop) is clear.
keyer.HOLE_PX = 150

# Crop boxes on the paper sheets (sheet px): each holds one subject; the keyer keeps only what joins its middle.
PAPER_CUTS = {
    "ship-b.png": {
        "ship": (20, 20, 625, 428),
        "wreck": (688, 36, 1255, 452),
        "boat-row": (55, 515, 632, 672),
        "boat-sail": (708, 440, 1218, 682),
    },
    "people-c.png": {
        "mate": (105, 0, 625, 362),
        "melville": (760, 0, 1125, 378),
        "book": (205, 365, 462, 705),
        "journal": (622, 382, 1190, 705),
    },
}
# Sheet px boxes painted over before keying: the drifting boat's masthead under the wreck's keel.
CLEAR = {"wreck": [(930, 432, 990, 452)]}
# The whale sheet's subjects, by where their biggest piece lies (sheet px): a point inside each.
WHALE_CUTS = {"whale-swim": (330, 170), "whale-ram": (1060, 150), "whale-front": (280, 520), "whale-dive": (1000, 560)}


def cut_whales():
    sheet = Image.open(os.path.join(RAW, "whale-b.png")).convert("RGBA")
    alpha = np.asarray(sheet.getchannel("A"))
    solid = Image.fromarray(((alpha > 24) * 255).astype(np.uint8))
    for key, seed in WHALE_CUTS.items():
        im = solid.copy()
        ImageDraw.floodfill(im, seed, 128)
        mask = np.asarray(im) == 128
        # Grow the mask a little so the soft edge of the alpha comes along.
        grown = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))
        keep = np.asarray(grown) > 0
        rgba = np.asarray(sheet).copy()
        rgba[..., 3] = np.where(keep, rgba[..., 3], 0)
        out = Image.fromarray(rgba)
        box = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
        out = out.crop((max(0, box[0] - 6), max(0, box[1] - 6), min(sheet.width, box[2] + 6), min(sheet.height, box[3] + 6)))
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size)


def drop_fringe(im, paper):
    """The sheets leave a 1-2 px pale rim just outside each ink outline: near-paper pixels next to the clear
    background fade out, so no cream line shows on the sea. Pale sails and pages sit inside their outlines, so stay."""
    a = np.asarray(im).astype(np.float32)
    dist = np.sqrt(((a[..., :3] - paper) ** 2).sum(axis=2)) / 1.732
    clear = Image.fromarray(((a[..., 3] < 128) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))
    near = np.asarray(clear) > 0
    a[..., 3] = np.where(near, a[..., 3] * np.clip((dist - 16) / 30, 0, 1), a[..., 3])
    return Image.fromarray(a.astype(np.uint8))


def cut_paper():
    for name, cuts in PAPER_CUTS.items():
        sheet = Image.open(os.path.join(RAW, name)).convert("RGB")
        for key, box in cuts.items():
            crop = sheet.crop(box).copy()
            for cx0, cy0, cx1, cy1 in CLEAR.get(key, []):  # another subject's tip poking into the box: paint it paper
                ImageDraw.Draw(crop).rectangle((cx0 - box[0], cy0 - box[1], cx1 - box[0], cy1 - box[1]), fill=tuple(int(v) for v in np.asarray(crop)[2, 2]))
            rgb = np.asarray(crop).astype(np.float32)
            paper = np.median(np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3)]), axis=0)
            out = drop_fringe(keyer.cut(crop, *LO_HI), paper)
            out.save(os.path.join(OUT, key + ".png"))
            print(key, out.size)


def main():
    os.makedirs(OUT, exist_ok=True)
    cut_whales()
    cut_paper()


if __name__ == "__main__":
    main()
