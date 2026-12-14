"""Cut the octopus, the gull and the people out of their two generated 2x2 sheets (bearfish/art/cut.py's keyer).

Inputs (art/raw/, gpt-image-2.5-sunburst, 2048x1360, quality high, flow PaAiq3QqtQ7VrvVxIv9H, 2026-12-12; each the picked one of four):
  sheet-a.png: top left the octopus wrapping the gull (wings up), top right the octopus holding the gull (comic),
               bottom left the gull floating, bottom right the octopus swimming up, one arm raised.
  sheet-b.png: top left the Victoria harbour scene (a painted rectangle, cropped, not keyed), top right a gull snatching
               a man's sandwich, bottom left the woman with the camera, bottom right the two doubters.
Output: art/cut/<key>.png, transparent (the harbour opaque), trimmed.  Run: python3 cut.py (from this folder).
Needs Pillow + numpy.
"""
import importlib.util
import os
import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
SHEET_A = ["grab", "hold", "gull", "rise"]
SHEET_B = ["harbour", "snatch", "photographer", "doubters"]

_spec = importlib.util.spec_from_file_location("keyer", os.path.join(HERE, "..", "..", "bearfish", "art", "cut.py"))
keyer = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(keyer)


# The gull's white plumage is the paper's colour, so the keyer's flood would leak into it wherever the outline has a
# gap, and its "big enclosed patch of paper" rule would clear the breast. Here the flood is walled in by the ink
# (dilated a few px to close gaps) and the enclosed paper between arms is cleared only from hand-placed seeds
# (px in the trimmed cut-out), found by eye on a magenta check sheet.
WALL = 20  # distance from the paper that counts as ink for the wall
WALL_GROW = 5  # px of dilation (odd) that closes gaps in the outline
HOLES = {
    "grab": [(215, 580), (585, 548), (623, 577)],
    "hold": [(355, 430)],
    "gull": [],
    "rise": [(191, 558), (204, 622)],
    "snatch": [],
    "photographer": [],
    "doubters": [],
}


def walled_cut(cell, key, lo=10, hi=34, pad=6):
    rgb = np.asarray(cell.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3), rgb[:, :3].reshape(-1, 3), rgb[:, -3:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    raw = np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732
    dist = np.asarray(Image.fromarray(raw.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0))).astype(np.float32)
    wall = np.asarray(Image.fromarray(((dist >= WALL) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(WALL_GROW))) > 0
    step = 8
    seeds = [(x, 0) for x in range(0, w, step)] + [(x, h - 1) for x in range(0, w, step)]
    seeds += [(0, y) for y in range(0, h, step)] + [(w - 1, y) for y in range(0, h, step)]
    bg = keyer._flood(~wall, seeds)
    grown = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(WALL_GROW + 2))) > 0
    bg = grown & (dist < hi)
    alpha = np.where(bg, np.clip((dist - lo) / (hi - lo), 0, 1), 1.0)
    solid = Image.fromarray(((alpha > 0.05) * 255).astype(np.uint8))
    bridged = np.asarray(solid.filter(ImageFilter.MaxFilter(9))) > 0
    keep = keyer._flood(bridged, [(w // 2, h // 2), (w // 2, h // 3), (w // 2, 2 * h // 3), (w // 3, h // 2), (2 * w // 3, h // 2)])
    alpha = alpha * keep
    a = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - a)) / a, 0, 255), rgb)
    out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8))
    x0, y0, x1, y1 = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    out = out.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))
    return clear_holes(out, HOLES[key], paper, lo, hi)


def clear_holes(out, seeds, paper, lo, hi):
    """Paper enclosed between arms: flood from each seed over near-paper pixels, then fade it out like the edge."""
    if not seeds:
        return out
    a = np.asarray(out).astype(np.float32)
    dist = np.sqrt(((a[..., :3] - paper) ** 2).sum(axis=2)) / 1.732
    wall = np.asarray(Image.fromarray(((dist >= WALL) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(WALL_GROW))) > 0
    hole = keyer._flood(~wall, seeds)  # walled in like the outer flood, or it runs on into the white plumage
    hole = (np.asarray(Image.fromarray((hole * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(WALL_GROW + 2))) > 0) & (dist < hi)
    alpha = a[..., 3] / 255
    alpha = np.where(hole, np.minimum(alpha, np.clip((dist - lo) / (hi - lo), 0, 1)), alpha)
    rgb = a[..., :3]
    k = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(hole[..., None] & (alpha[..., None] < 1), np.clip((rgb - paper * (1 - k)) / k, 0, 255), rgb)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8))


def painted_rect(cell):
    """The harbour is a full painting on the paper: crop to where it differs from the paper, a few px inside its edge."""
    rgb = np.asarray(cell.convert("RGB")).astype(np.float32)
    paper = np.median(np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3)]), axis=0)
    ink = np.sqrt(((rgb - paper) ** 2).sum(axis=2)) > 40
    rows = np.nonzero(ink.mean(axis=1) > 0.5)[0]
    cols = np.nonzero(ink.mean(axis=0) > 0.5)[0]
    return cell.crop((cols[0] + 6, rows[0] + 6, cols[-1] - 5, rows[-1] - 5))


# Cells whose drawing runs past the sheet's half-way lines (the hero's lower arms), as sheet px boxes.
BOXES = {"grab": (0, 0, 1024, 820)}


def cells(path, keys):
    sheet = Image.open(os.path.join(RAW, path)).convert("RGB")
    cw, ch = sheet.width // 2, sheet.height // 2
    for i, key in enumerate(keys):
        r, c = divmod(i, 2)
        cell = sheet.crop(BOXES.get(key, (c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)))
        out = painted_rect(cell) if key == "harbour" else walled_cut(cell, key)
        out.save(os.path.join(OUT, key + ".png"))


def main():
    os.makedirs(OUT, exist_ok=True)
    cells("sheet-a.png", SHEET_A)
    cells("sheet-b.png", SHEET_B)
    for f in sorted(x for x in os.listdir(OUT) if x.endswith(".png")):
        print(f, Image.open(os.path.join(OUT, f)).size)


if __name__ == "__main__":
    main()
