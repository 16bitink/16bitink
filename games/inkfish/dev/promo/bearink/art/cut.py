"""Cut the pen-and-ink bear, golden fish and salmon out of their restyled 4x2 sheets: bearfish/art/cut.py's method
(its `cut` keyer is imported, not copied), pointed at bearink's folders.

Inputs (art/raw/): bear-ink.png (bearfish's bear-sheet-up.png restyled with gpt-image-2.5-sunburst, 1280x720) and
fish-ink.png (bearfish's fish-sheet-b.png restyled the same way: six golden-fish poses and two salmon).
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.

The sheets are scaled 2x first, so the cut-outs come out the old cut-outs' size and the short's BEAR_SCALE still fits.
"""
import importlib.util
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('bearfish_cut', os.path.join(HERE, '..', '..', 'bearfish', 'art', 'cut.py'))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)

RAW = os.path.join(HERE, 'raw')
OUT = os.path.join(HERE, 'cut')
UP = 2  # the restyled sheets are 1280x720: scaled 2x (Lanczos + a light unsharp) to the old 2560x1440 sheet's size first
BEAR_LO_HI = C.BEAR_LO_HI
FISH_LO_HI = (C.FISH_LO_HI[0], C.FISH_LO_HI[1], 3)  # erode 3: pulls the edge in past the paper fringe, onto the ink outline
# The grab panel came with its own small gold fish (and water drops) between the paws; the short lays its own golden
# fish there. This polygon (raw bear-ink.png pixels) is painted paper before keying, so it is cut away with the paper.
GRAB_FISH = [(779, 350), (838, 348), (838, 384), (843, 432), (856, 448), (822, 448), (818, 425), (805, 417),
             (790, 422), (782, 415), (774, 408), (779, 398)]


def paper_of(sheet):
    a = np.asarray(sheet).astype(np.float32)
    return tuple(int(v) for v in np.median(np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3)]), axis=0))


def load(path, fish_poly=None):
    sheet = Image.open(os.path.join(RAW, path)).convert('RGB')
    if fish_poly:
        ImageDraw.Draw(sheet).polygon(fish_poly, fill=paper_of(sheet))
    big = sheet.resize((sheet.width * UP, sheet.height * UP), Image.LANCZOS)
    return big.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))


# Drawings that spill over their grid cell (raw pixels): the long salmon reaches into the next cell.
BOXES = {'salmon': (604, 360, 1004, 720), 'salmon-flop': (1004, 360, 1280, 720)}


# Enclosed paper patches smaller than the keyer's default that are still background: the granting fish (eyes shut,
# so no eye whites to lose) has a gap of paper between its body and fins.
HOLES = {'fish-grant': 900}
# Specks of the panel's own fish left on the grab pose's paw tips (grab.png pixels): repainted in the paw's brown.
PAW_TIPS = [(206, 24, 252, 112), (340, 30, 380, 124)]


def repaint_gold(im, boxes, rgb=(122, 74, 42)):
    a = np.asarray(im).copy()
    r, g, b = (a[..., i].astype(int) for i in range(3))
    gold = (r > 170) & (g > 90) & (b < 110) & (r - b > 90)
    box = np.zeros(gold.shape, bool)
    for x0, y0, x1, y1 in boxes:
        box[y0:y1, x0:x1] = True
    hit = np.asarray(Image.fromarray(((gold & box) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    a[hit & box, :3] = rgb
    return Image.fromarray(a)


def sheet_cells(sheet, keys, lo_hi):
    cw, ch = sheet.width / 4, sheet.height / 2
    for i, key in enumerate(keys):
        r, c = divmod(i, 4)
        box = tuple(v * UP for v in BOXES[key]) if key in BOXES else (round(c * cw), round(r * ch), round((c + 1) * cw), round((r + 1) * ch))
        cell = sheet.crop(box)
        C.HOLE_PX = HOLES.get(key, 5000)
        out = C.cut(cell, *lo_hi)
        if key == 'grab':
            out = repaint_gold(out, PAW_TIPS)
        out.save(os.path.join(OUT, key + '.png'))


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet_cells(load('bear-ink.png', GRAB_FISH), C.BEAR_KEYS, BEAR_LO_HI)
    sheet_cells(load('fish-ink.png'), C.FISH_KEYS, FISH_LO_HI)
    for f in sorted(x for x in os.listdir(OUT) if x.endswith('.png')):
        print(f, Image.open(os.path.join(OUT, f)).size)


if __name__ == '__main__':
    main()
