"""Cut the bear, the golden fish and the salmon out of their generated 4x2 sheets (devstory/art/cut.py's method).

Inputs (art/raw/): bear-sheet-up.png (sheet B, gpt-image-2.5-sunburst 1280x720, Topaz High Fidelity V3 2x -> 2560x1440)
and fish-sheet-b.png (1280x720: six golden-fish poses and two salmon).
Output: art/cut/<key>.png, transparent, trimmed.  Run: python3 cut.py (from this folder). Needs Pillow + numpy.

The cream paper is keyed by flood-fill from each cell's border over pixels near the paper colour (sampled at the
sheet's corners), so pale fins and the tan muzzle inside the outline stay; a soft alpha ramp keeps the watercolour edge.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")
BEAR_KEYS = ["think", "smart", "amazed", "shocked", "swipe", "dopey", "grab", "neutral"]
FISH_KEYS = ["fish-open", "fish-shut", "fish-worried", "fish-horrified", "fish-grant", "fish-sly", "salmon", "salmon-flop"]
BEAR_LO_HI = (16, 40, 5)  # distance from the paper colour: <=lo background, >=hi solid (the Topaz paper is grainier)
FISH_LO_HI = (8, 30, 0)  # the pale fins stay nearly opaque
HOLE_PX = 5000  # an enclosed patch of paper bigger than this (between arms and head) is background too; eye whites are smaller


def _flood(mask, seeds):
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    for x, y in seeds:
        if im.getpixel((x, y)) == 255:
            ImageDraw.floodfill(im, (x, y), 128)
    return np.asarray(im) == 128


def _holes(mask, min_px):
    """Connected patches of `mask` larger than min_px (4-connected, via repeated flood fill)."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    out = np.zeros(mask.shape, bool)
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys[::97], xs[::97]):
        if im.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(im, (int(x), int(y)), 100)
        patch = np.asarray(im) == 100
        if patch.sum() > min_px:
            out |= patch
        im = Image.fromarray(np.where(patch, 50, np.asarray(im)).astype(np.uint8)).copy()  # copy: fromarray is read-only
    return out


def cut(im, lo, hi, erode=0, pad=6):
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    border = np.concatenate([rgb[:3].reshape(-1, 3), rgb[-3:].reshape(-1, 3), rgb[:, :3].reshape(-1, 3), rgb[:, -3:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    dist = np.asarray(Image.fromarray((np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)
    cand = dist < hi
    step = max(1, min(w, h) // 200)
    seeds = [(x, 0) for x in range(0, w, step)] + [(x, h - 1) for x in range(0, w, step)]
    seeds += [(0, y) for y in range(0, h, step)] + [(w - 1, y) for y in range(0, h, step)]
    bg = _flood(cand, seeds) | _holes(dist < hi - 8, HOLE_PX * (w * h) / (640 * 717))
    alpha = np.where(bg, np.clip((dist - lo) / (hi - lo), 0, 1), 1.0)
    solid = Image.fromarray(((alpha > 0.05) * 255).astype(np.uint8))
    bridged = np.asarray(solid.filter(ImageFilter.MaxFilter(9))) > 0
    keep = _flood(bridged, [(w // 2, h // 2), (w // 2, h // 3), (w // 2, 2 * h // 3), (w // 3, h // 2), (2 * w // 3, h // 2)])
    alpha = alpha * keep
    if erode:  # pull the edge in past the Topaz paper fringe, and drop pale specks left along it
        a8 = Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(erode)).filter(ImageFilter.GaussianBlur(0.8))
        alpha = np.minimum(alpha, np.asarray(a8).astype(np.float32) / 255)
        clear = Image.fromarray(((alpha < 0.5) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(4 * erode + 1))
        pale = (np.asarray(clear) > 0) & (dist < 120)
        alpha = np.where(pale, alpha * np.clip((dist - 60) / 60, 0, 1), alpha)
    # un-blend the paper from the soft edge so no cream halo shows on the river
    a = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - a)) / a, 0, 255), rgb)
    out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8))
    x0, y0, x1, y1 = out.getchannel("A").point(lambda v: 255 if v > 12 else 0).getbbox()
    return out.crop((max(0, x0 - pad), max(0, y0 - pad), min(w, x1 + pad), min(h, y1 + pad)))


def drop_painted_fish(im):
    """The grab panel came with a small painted fish between the paws; the short lays its own golden fish there,
    so the painted one's gold (the tail shows past the new fish) is made transparent."""
    a = np.asarray(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gold = (r > 190) & (g > 120) & (b < 110) & (r - b > 110)  # saturated gold only: the fur's warm highlights stay
    h, w = gold.shape
    box = np.zeros_like(gold)
    box[0:175, 200:362] = True  # up to the right paw's knuckles
    mask = Image.fromarray(((gold & box) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    out = a.copy()
    out[..., 3] = np.where(np.asarray(mask) > 0, 0, out[..., 3])
    return Image.fromarray(out.astype(np.uint8))


def sheet_cells(path, keys, margin, lo_hi):
    sheet = Image.open(os.path.join(RAW, path)).convert("RGB")
    cw, ch = sheet.width / 4, sheet.height / 2
    for i, key in enumerate(keys):
        r, c = divmod(i, 4)
        cell = sheet.crop((max(0, round(c * cw) - margin), round(r * ch), min(sheet.width, round((c + 1) * cw) + margin), round((r + 1) * ch)))
        out = cut(cell, *lo_hi)
        if key.startswith("fish-"):  # the golden fish came out pale: warm its gold up
            rgb, a = out.convert("RGB"), out.getchannel("A")
            out = ImageEnhance.Color(rgb).enhance(1.45)
            out.putalpha(a)
        if key == "grab":
            out = drop_painted_fish(out)
        out.save(os.path.join(OUT, key + ".png"))


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet_cells("bear-sheet-up.png", BEAR_KEYS, 0, BEAR_LO_HI)
    sheet_cells("fish-sheet-b.png", FISH_KEYS, 0, FISH_LO_HI)
    for f in sorted(x for x in os.listdir(OUT) if x.endswith(".png")):
        print(f, Image.open(os.path.join(OUT, f)).size)


if __name__ == "__main__":
    main()
