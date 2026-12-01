"""Cut the bear's and the golden fish's cut-out rig parts out of their generated part sheets: bearfish/art/cut.py's
method (its `cut` keyer is imported, not copied), as bearink/art/cut.py does.

Inputs (art/raw/): bear-parts-b.png and fish-parts-a.png, made with gpt-image-2.5-sunburst (2K, medium) from #174's
bearink/art/raw/bear-ink.png and fish-ink.png as references: each part drawn apart on cream paper.
(bear-parts-a.png and fish-parts-b.png are the other variations, unused.)
Output: art/cut/<part>.png, transparent, trimmed. The rig's pivots (in these PNGs' pixels) live in ../parts.ts.
Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os

from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('bearfish_cut', os.path.join(HERE, '..', '..', 'bearfish', 'art', 'cut.py'))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)

RAW = os.path.join(HERE, 'raw')
OUT = os.path.join(HERE, 'cut')
K = 2048 / 2000  # the boxes were read off a 2000 px wide view of the 2048 px sheets

# Each part's box on its sheet (view pixels: x0, y0, x1, y1), with room round it; the keyer trims to the drawing.
BEAR = {
    'torso': (60, 50, 765, 625),
    'head': (840, 2, 1240, 385),
    'muzzle': (1470, 80, 1710, 295),
    'upper-l': (840, 362, 1310, 595),
    'upper-r': (1385, 362, 1850, 595),
    'fore-l': (790, 588, 1265, 815),
    'fore-r': (1420, 588, 1895, 815),
    'paw-open': (600, 785, 890, 1100),
    'paw-grip': (1012, 822, 1290, 1100),
    'paw-chin': (1450, 810, 1710, 1100),
}
FISH = {
    'crown': (290, 90, 520, 315),
    'dorsal': (675, 25, 1235, 360),
    'body': (390, 335, 1115, 640),
    'tail': (1215, 45, 1900, 910),
    'pectoral': (195, 655, 485, 950),
    'pelvic': (605, 675, 1020, 1105),
    'anal': (1080, 685, 1590, 1065),
}
BEAR_LO_HI = (14, 38, 3)
FISH_LO_HI = (8, 30, 3)


def cut_sheet(name, boxes, lo_hi):
    sheet = Image.open(os.path.join(RAW, name)).convert('RGB')
    for key, (x0, y0, x1, y1) in boxes.items():
        cell = sheet.crop(tuple(round(v * K) for v in (x0, y0, x1, y1)))
        C.HOLE_PX = 900
        out = C.cut(cell, *lo_hi)
        out.save(os.path.join(OUT, key + '.png'))
        print(key, out.size)


def main():
    os.makedirs(OUT, exist_ok=True)
    cut_sheet('bear-parts-b.png', BEAR, BEAR_LO_HI)
    cut_sheet('fish-parts-a.png', FISH, FISH_LO_HI)


if __name__ == '__main__':
    main()
