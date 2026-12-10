"""Cut the orcapod animals (#13) out of their generated 4x2 sheet (bearfish/art/cut.py's method).

Inputs (art/raw/): sheet-b.png (four other toothed whales, 2x2), sheet-a.png (gpt-image-2.5-sunburst, cream paper, 4 columns x 2 rows,
Topaz 2x to 2560x1440).
Output: art/cut/<id>.png, transparent, trimmed, every animal facing RIGHT.  Run: python3 cut.py (from this folder).
Needs Pillow + numpy.

The cream paper is keyed by flood-fill from the sheet border over pixels near the paper colour (sampled at the
sheet's edges), so pale bellies and white patches inside the ink outline stay; a soft alpha ramp keeps the
watercolour edge and the paper is un-blended from it so no cream halo shows over blue water. The paintings don't
always sit square in their cells, so instead of cropping cells the whole sheet is keyed once, split into connected
figures, and each figure goes to the cell its centre falls in.
"""
from __future__ import annotations

import os
from typing import NamedTuple

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "raw")
OUT = os.path.join(HERE, "cut")


class Sheet(NamedTuple):
    file: str
    ids: tuple[str | None, ...]  # row-major, 4 per row; None = cell not used
    flip: frozenset[str]  # ids painted facing left
    patches: tuple[tuple[str, tuple[int, int, int, int]], ...] = ()  # (file, box) pasted over the sheet before keying
    cols: int = 4
    rows: int = 2


SHEETS = (
    Sheet("sheet-a.png", ("newborn", "juvenile", "sprouter", "mother", "bull", "grandma", "pair", "salmon"), frozenset()),
    # the menopause comparison (block 13): gpt-image-2.5-sunburst 1K, 2x2, Lanczos 2x to 2560x1440 (no paid upscale)
    Sheet("sheet-b.png", ("pilot", "falsekiller", "narwhal", "beluga"), frozenset(), cols=2, rows=2),
)
LO, HI = 14, 34  # distance from the paper colour: <=LO background, >=HI solid
CHROMA_WEIGHT = 2.0
FRINGE = 7  # px window: how far past the flooded paper the unblurred key reaches
HOLE_DIST = 7  # an enclosed hole must be this close to the paper (sails are close in brightness, not in warmth)
HOLE_FRAC = 0.004  # an enclosed patch of paper bigger than this share of the sheet is background (between a boat's sails and mast)
MIN_FIG_FRAC = 0.02  # a figure smaller than this share of its cell's biggest figure is a stray speck
PAD = 6
EDGE_SHRINK = 3  # px MinFilter window: pulls the alpha edge 1 px inside the ink outline (the paper halo sits outside it)
EDGE_BAND = 7  # px window: pixels this close to the edge take the darkest nearby opaque colour, so no light rim shows
ENCLOSED_PAPER = {"sailboat"}
SOLID_BODY = {"beluga"}  # a white body close to the paper: the key bites holes into it, so every enclosed hole is filled back  # rigging closes off triangles of paper
PAPER_PATCH_PX = 120
RAIL_FRAC = 0.05  # the lifeline rail stands this share of the sprite height above the hull's top
CLOTH_MIN_FRAC = 0.02  # a sail or the hull: a cool-white patch at least this share of the sprite


def _paper(rgb: np.ndarray) -> np.ndarray:
    border = np.concatenate([rgb[:4].reshape(-1, 3), rgb[-4:].reshape(-1, 3), rgb[:, :4].reshape(-1, 3), rgb[:, -4:].reshape(-1, 3)])
    return np.median(border, axis=0)


def _dist(rgb: np.ndarray, paper: np.ndarray) -> np.ndarray:
    """Distance from the paper colour; the paper is warm, so a cool white (the sailboat's sails) counts as far."""
    euclid = np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732
    warmth = np.abs((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]))
    coolness = np.clip((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]), 0, None)  # one-sided: warm haze stays near
    d = np.maximum(euclid, CHROMA_WEIGHT * coolness)
    # the generator rings a 1 px halo lighter than the paper around each outline: a warm pixel brighter than the paper is paper
    halo = (rgb.sum(axis=2) > paper.sum() - 6) & (warmth < 8)
    return np.where(halo, 0, d).clip(0, 255).astype(np.float32)


def _blur(d: np.ndarray) -> np.ndarray:
    return np.asarray(Image.fromarray(d.astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)


def _components(mask: np.ndarray, stride: int = 23) -> list[np.ndarray]:
    """4-connected patches of `mask` (repeated flood fill from a sparse lattice of seeds)."""
    im = Image.fromarray((mask * 255).astype(np.uint8)).copy()
    out: list[np.ndarray] = []
    ys, xs = np.nonzero(mask)
    for y, x in zip(ys[::stride], xs[::stride]):
        if im.getpixel((int(x), int(y))) != 255:
            continue
        ImageDraw.floodfill(im, (int(x), int(y)), 100)
        arr = np.asarray(im)
        patch = arr == 100
        out.append(patch)
        im = Image.fromarray(np.where(patch, 50, arr).astype(np.uint8)).copy()  # copy: fromarray is read-only
    return out


def key_sheet(sheet: Image.Image) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    """Returns (rgb un-blended from the paper, alpha 0..1, solid figure mask, the paper colour)."""
    rgb = np.asarray(sheet.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    paper = _paper(rgb)
    raw = _dist(rgb, paper)
    dist = _blur(raw)
    border = np.zeros((h, w), bool)
    border[[0, -1], :] = True
    border[:, [0, -1]] = True
    cand = dist < HI
    im = Image.fromarray((cand * 255).astype(np.uint8)).copy()
    for y, x in zip(*np.nonzero(border & cand)):
        if im.getpixel((int(x), int(y))) == 255:
            ImageDraw.floodfill(im, (int(x), int(y)), 128)
    bg = np.asarray(im) == 128
    big_holes = [p for p in _components((dist < HOLE_DIST) & ~bg, stride=41) if p.sum() > HOLE_FRAC * h * w]
    for p in big_holes:
        bg |= p
    # the blur keeps the flood out of the outline's last 2 px of paper; key that fringe on the unblurred distance
    fringe = np.asarray(Image.fromarray((bg * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(FRINGE))) > 0
    alpha = np.where(bg, np.clip((dist - LO) / (HI - LO), 0, 1), 1.0)
    # in the fringe, any pixel at least as light as the paper and not clearly cool is the upscaler's light halo
    warmth = np.abs((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]))
    light = (rgb.sum(axis=2) > paper.sum() - 10) & (warmth < 22)
    alpha = np.where(fringe, np.minimum(alpha, np.where(light, 0.0, np.clip((raw - LO) / (HI - LO), 0, 1))), alpha)
    alpha = np.where(bg & light, 0.0, alpha)  # a faint light wash the upscaler left on the open paper
    a = np.maximum(alpha, 0.2)[..., None]
    rgb = np.where(alpha[..., None] < 1, np.clip((rgb - paper * (1 - a)) / a, 0, 255), rgb)
    solid = Image.fromarray(((alpha > 0.05) * 255).astype(np.uint8))
    bridged = np.asarray(solid.filter(ImageFilter.MaxFilter(9))) > 0
    return rgb, alpha, bridged, paper


def clear_enclosed_paper(im: Image.Image, paper: np.ndarray) -> Image.Image:
    """Make enclosed patches of bare paper transparent: on the sailboat the paper shows through triangles closed by
    thin lines (the backstay, the lifelines, under the boom), so the flood from the sheet border never reaches it.
    The sails are a cool white, far from the warm paper, so only patches that match the paper closely (and are
    bigger than a speck) go."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3]
    warm = np.abs((rgb[..., 2] - rgb[..., 0]) - (paper[2] - paper[0]))  # two-sided: a sail's warm shading is not paper
    d = np.maximum(np.sqrt(((rgb - paper) ** 2).sum(axis=2)) / 1.732, CHROMA_WEIGHT * warm)
    patches = [p for p in _components((d < 9) & (a[..., 3] > 0), stride=7) if p.sum() > PAPER_PATCH_PX]
    if not patches:
        return im
    hole = np.any(patches, axis=0)
    grown = np.asarray(Image.fromarray((hole * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    keep = np.where(grown, np.clip((d - 4) / 10, 0, 1), 1.0)
    keep = np.where(hole, 0.0, keep)
    out = a.copy()
    out[..., 3] *= keep
    return Image.fromarray(out.astype(np.uint8))


def _convex_hull(xs: np.ndarray, ys: np.ndarray) -> list[tuple[int, int]]:
    """Andrew's monotone chain over the given points."""
    pts = sorted(set(zip(xs.tolist(), ys.tolist())))
    if len(pts) < 3:
        return pts

    def cross(o: tuple[int, int], a: tuple[int, int], b: tuple[int, int]) -> int:
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    def half(points: list[tuple[int, int]]) -> list[tuple[int, int]]:
        out: list[tuple[int, int]] = []
        for p in points:
            while len(out) >= 2 and cross(out[-2], out[-1], p) <= 0:
                out.pop()
            out.append(p)
        return out[:-1]

    return half(pts) + half(pts[::-1])


def solid_cloth(im: Image.Image, original: Image.Image, paper: np.ndarray) -> Image.Image:
    """The sailboat's sails and hull are a cool white close to the paper in brightness, and their cream-shaded edges
    let the paper key bite holes into them. So the boat is made solid by shape instead: the sail plan (the convex hull
    of both sails, down to the boom), each sail's own hull, and the hull plus the deck up to the
    lifeline rail (the rail and stanchions over paper read as one solid bulwark). Solid parts get the original paint;
    only the open sky outside the sail plan (aft of the backstay, under the boom) keeps the key."""
    a = np.asarray(im).astype(np.float32)
    rgb0 = np.asarray(original).astype(np.float32)
    h, w = a.shape[:2]
    cool = (rgb0[..., 2] - rgb0[..., 0]) - (paper[2] - paper[0])
    cloth = (cool > 8) & (rgb0.sum(axis=2) > 600)
    cloth = np.asarray(Image.fromarray((cloth * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))) > 0  # cut stays
    patches = [p for p in _components(cloth, stride=11) if p.sum() >= CLOTH_MIN_FRAC * cloth.size]
    tops = [int(np.nonzero(p.any(axis=1))[0].min()) for p in patches]
    hull = patches[int(np.argmax(tops))]
    sails = [p for p, t in zip(patches, tops) if p is not hull]
    solid = Image.new("L", (w, h), 0)
    draw = ImageDraw.Draw(solid)

    def fill(mask: np.ndarray, below: int | None = None) -> None:
        ys, xs = np.nonzero(mask)
        poly = _convex_hull(xs, ys)
        layer = Image.new("L", (w, h), 0)
        ImageDraw.Draw(layer).polygon(poly, fill=255)
        arr = np.asarray(layer).copy()
        if below is not None:
            arr[below:] = 0
        solid.paste(255, mask=Image.fromarray(arr))

    main_foot = min(int(np.nonzero(p.any(axis=1))[0].max()) for p in sails)
    fill(np.any(sails, axis=0), below=main_foot + 2)  # the sail plan, the slot by the mast included, down to the boom
    for p in sails:
        fill(p)
    fill(hull)
    # the deck between the lifelines: each row filled between its outermost rail/stanchion pixels (follows the pulpits)
    hull_top = int(np.nonzero(hull.any(axis=1))[0].min())
    for y in range(max(0, hull_top - int(RAIL_FRAC * h)), hull_top + 1):
        xs = np.nonzero(rgb0[y].sum(axis=1) < 450)[0]
        if len(xs) >= 2:
            draw.line((int(xs.min()), y, int(xs.max()), y), fill=255)
    grown = np.asarray(solid.filter(ImageFilter.MaxFilter(5))) > 0
    out = a.copy()
    out[..., :3] = np.where(grown[..., None], rgb0, a[..., :3])
    out[..., 3] = np.where(grown, 255, a[..., 3])
    return Image.fromarray(out.astype(np.uint8))


def fill_holes(im: Image.Image, original: Image.Image) -> Image.Image:
    """Make every transparent patch the border can't reach opaque again, with the original paint (the beluga's back)."""
    a = np.asarray(im).astype(np.float32)
    clear = Image.fromarray(((a[..., 3] < 128) * 255).astype(np.uint8)).copy()
    h, w = clear.size[1], clear.size[0]
    for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]:
        if clear.getpixel((x, y)) == 255:
            ImageDraw.floodfill(clear, (x, y), 128)
    hole = np.asarray(clear) == 255
    hole = np.asarray(Image.fromarray((hole * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    hole &= a[..., 3] < 255
    out = a.copy()
    out[..., :3] = np.where(hole[..., None], np.asarray(original).astype(np.float32), a[..., :3])
    out[..., 3] = np.where(hole, 255, a[..., 3])
    return Image.fromarray(out.astype(np.uint8))


def defringe(im: Image.Image) -> Image.Image:
    """Remove the light rim the paper leaves just outside the ink outline: shrink the alpha by 1 px with a soft
    edge, then let the edge band take the darkest opaque colour around it (every animal here has a dark outline)."""
    a = np.asarray(im).astype(np.float32)
    alpha = Image.fromarray(a[..., 3].astype(np.uint8))
    shrunk = alpha.filter(ImageFilter.MinFilter(EDGE_SHRINK)).filter(ImageFilter.GaussianBlur(0.7))
    new_a = np.minimum(a[..., 3], np.asarray(shrunk).astype(np.float32))
    solid = a[..., 3] > 200
    inner = np.asarray(Image.fromarray((solid * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(EDGE_BAND))) > 0
    band = (new_a > 0) & ~inner
    rgb = a[..., :3].copy()
    lit = np.where(solid[..., None], rgb, 255).astype(np.uint8)
    darkest = np.dstack([np.asarray(Image.fromarray(lit[..., c]).filter(ImageFilter.MinFilter(EDGE_BAND))) for c in range(3)])
    rgb = np.where(band[..., None], np.minimum(rgb, darkest), rgb)
    return Image.fromarray(np.dstack([rgb, new_a]).clip(0, 255).astype(np.uint8))


def cut_sheet(spec: Sheet) -> None:
    sheet = Image.open(os.path.join(RAW, spec.file)).convert("RGB")
    for file, box in spec.patches:
        sheet.paste(Image.open(os.path.join(RAW, file)).convert("RGB").crop(box), box[:2])
    rgb, alpha, bridged, paper = key_sheet(sheet)
    h, w = alpha.shape
    figures: dict[int, list[np.ndarray]] = {}
    for comp in _components(bridged):
        ys, xs = np.nonzero(comp)
        cell = int(min(spec.rows - 1, ys.mean() // (h / spec.rows)) * spec.cols + min(spec.cols - 1, xs.mean() // (w / spec.cols)))
        figures.setdefault(cell, []).append(comp)
    for cell, key in enumerate(spec.ids):
        if key is None:
            continue
        comps = figures.get(cell, [])
        if not comps:
            raise SystemExit(f"{spec.file}: nothing found in cell {cell} ({key})")
        biggest = max(c.sum() for c in comps)
        mask = np.zeros((h, w), bool)
        for c in comps:
            if c.sum() >= MIN_FIG_FRAC * biggest:
                mask |= c
        a = alpha * mask
        out = Image.fromarray(np.dstack([rgb, a * 255]).astype(np.uint8))
        x0, y0, x1, y1 = Image.fromarray(((a > 0.05) * 255).astype(np.uint8)).getbbox()
        box = (max(0, x0 - PAD), max(0, y0 - PAD), min(w, x1 + PAD), min(h, y1 + PAD))
        out = out.crop(box)
        if key in ENCLOSED_PAPER:
            out = clear_enclosed_paper(out, paper)
            out = solid_cloth(out, sheet.convert("RGB").crop(box), paper)
        if key in SOLID_BODY:
            out = fill_holes(out, sheet.convert("RGB").crop(box))
        out = defringe(out)
        if key in spec.flip:
            out = out.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        out.save(os.path.join(OUT, key + ".png"))
        print(f"{key:20s} {out.size}")


def main() -> None:
    os.makedirs(OUT, exist_ok=True)
    for spec in SHEETS:
        if os.path.exists(os.path.join(RAW, spec.file)):
            cut_sheet(spec)


if __name__ == "__main__":
    main()
