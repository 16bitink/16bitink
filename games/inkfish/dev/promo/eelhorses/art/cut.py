"""Cut the painted horses out of their generated 2x2 sheet (bearfish/art/cut.py's keyer).

Input: art/raw/sheet-d.png (erode 3 drops the cream fringe between tail hairs; gpt-image-2.5-sunburst, 2048x1360, medium; the picked one of four variations):
top left the bay alert, top right the bay startled, bottom left the chestnut alert, bottom right the chestnut startled.
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
KEYS = ["bay-alert", "bay-shock", "chestnut-alert", "chestnut-shock"]
LO_HI = (10, 34, 3)  # distance from the paper colour: <=lo background, >=hi solid (the sheet's paper is clean)

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)


def drop_paper_slivers(im, paper):
    """Cream paper caught between mane and tail hairs: near-paper pixels within a few px of the clear background go
    clear too. Teeth, eye whites and the blaze sit deep inside the outline, so they stay."""
    a = np.asarray(im).astype(np.float32)
    dist = np.sqrt(((a[..., :3] - paper) ** 2).sum(axis=2)) / 1.732
    alpha = Image.fromarray(a[..., 3].astype(np.uint8))
    edge = np.asarray(alpha.filter(ImageFilter.MinFilter(13))) < 128
    pale = (dist < 30) & edge
    a[..., 3] = np.where(pale, a[..., 3] * np.clip((dist - 12) / 18, 0, 1), a[..., 3])
    return Image.fromarray(a.astype(np.uint8))


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet = Image.open(os.path.join(RAW, "sheet-d.png")).convert("RGB")
    cw, ch = sheet.width / 2, sheet.height / 2
    for i, key in enumerate(KEYS):
        r, c = divmod(i, 2)
        cell = sheet.crop((round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch)))
        rgb = np.asarray(cell).astype(np.float32)
        paper = np.median(np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3)]), axis=0)
        out = drop_paper_slivers(keyer.cut(cell, *LO_HI), paper)
        out.save(os.path.join(OUT, key + ".png"))
        print(key, out.size)


if __name__ == "__main__":
    main()
