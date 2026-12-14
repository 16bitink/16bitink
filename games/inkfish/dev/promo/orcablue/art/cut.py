"""Cut the research boat and the amazed scientist out of their generated sheet (bearfish/art/cut.py's keyer).

Input: art/raw/boat-a.png (gpt-image-2.5-sunburst, 1280x720, high; the picked one of four variations a-d, flow
qePFQFN86sByFQNMulUs): left, a small white research boat side-on, bow left, a scientist with a telephoto camera and
a bearded one pointing; right, the same scientist from the waist up, camera lowered, amazed.
Output: art/cut/boat.png and art/cut/scientist.png, transparent, trimmed.
Run: python3 cut.py (from this folder). Needs Pillow + numpy.
"""
import importlib.util
import os
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
LO_HI = (10, 34)
SPLIT_X = 815  # the gap between the boat and the close-up
RAIL_BAND = (150, 362)  # sheet rows from above the people's heads down to the deck line

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)


def main():
    sheet = Image.open(os.path.join(RAW, "boat-a.png")).convert("RGB")
    w, h = sheet.size
    os.makedirs(OUT, exist_ok=True)
    # The white hull is nearly the paper's colour, so the keyer's "big enclosed paper is background" rule would
    # punch holes in it: switch that rule off for the boat, and clear only the paper seen through the rails
    # (enclosed near-paper patches above the deck line, RAIL_BAND in sheet rows), by painting them the
    # paper's exact colour first so the border flood takes them.
    boat = sheet.crop((0, 0, SPLIT_X, h))
    keyer.HOLE_PX = 10 ** 9
    a = np.asarray(boat).astype(np.float32)
    paper = np.median(np.concatenate([a[:3].reshape(-1, 3), a[-3:].reshape(-1, 3)]), axis=0)
    near = np.sqrt(((a - paper) ** 2).sum(axis=2)) / 1.732 < 12
    band = np.zeros(near.shape, bool)
    band[RAIL_BAND[0]:RAIL_BAND[1]] = True
    a[near & band] = paper
    boat = Image.fromarray(a.astype(np.uint8))
    parts = {"boat": keyer.cut(boat, *LO_HI, erode=3)}
    keyer.HOLE_PX = 5000
    parts["scientist"] = keyer.cut(sheet.crop((SPLIT_X, 0, w, h)), *LO_HI, erode=3)
    for key, part in parts.items():
        part.save(os.path.join(OUT, f"{key}.png"))
        print(key, part.size)


if __name__ == "__main__":
    main()
