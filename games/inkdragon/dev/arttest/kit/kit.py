"""Pixel parts kit test (chunky cat base, 128x128).
Each part variant was inpainted on the same base inside a fixed slot rectangle, so a part = that rectangle cut
from its variant. A monster = base + one variant per slot (or the base's own) + a fur recolour.
  python3 kit/kit.py  ->  review/kit-parts.png (every variant) and review/kit-lineup.png (24 random monsters)"""
import colorsys
import random
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).parent
REVIEW = HERE.parent / 'review'
BASE = HERE.parent / 'pixel' / 'raw' / 'chunky-0.png'
PAPER = (244, 237, 220, 255)


@dataclass(frozen=True)
class SlotRect:
    x: int
    y: int
    w: int
    h: int


SLOTS = {
    'ears': SlotRect(60, 10, 56, 26),
    'eyes': SlotRect(74, 38, 40, 14),
    'mouth': SlotRect(86, 52, 22, 12),
    'tail': SlotRect(8, 8, 32, 52),
    'feet': SlotRect(20, 96, 92, 20),
}
# fur colours: (hue shift in degrees, saturation factor, value factor)
COATS = [(0, 1, 1), (-25, 0.25, 1.05), (180, 0.6, 0.95), (200, 0.5, 0.75), (-15, 1.1, 0.7),
         (90, 0.55, 1.0), (260, 0.45, 0.95), (30, 0.8, 1.1)]


def load(p: Path) -> np.ndarray:
    return np.array(Image.open(p).convert('RGBA'))


def variants() -> dict[str, list[tuple[str, np.ndarray]]]:
    base = load(BASE)
    out = {slot: [('base', base)] for slot in SLOTS}
    for f in sorted((HERE / 'raw').glob('*.png')):
        slot = f.stem.split('-')[0]
        out[slot].append((f.stem, load(f)))
    return out


def compose(picks: dict[str, np.ndarray]) -> np.ndarray:
    img = load(BASE).copy()
    for slot, r in SLOTS.items():
        src = picks[slot]
        img[r.y:r.y + r.h, r.x:r.x + r.w] = src[r.y:r.y + r.h, r.x:r.x + r.w]
    return img


def recolour(img: np.ndarray, hue: float, sat: float, val: float) -> np.ndarray:
    """Recolour the orange fur ramp only (hue 10-50 deg, saturated, not too dark); cream, outline, pink stay."""
    out = img.copy()
    h, w = img.shape[:2]
    for y in range(h):
        for x in range(w):
            r, g, b, a = img[y, x]
            if a == 0:
                continue
            hh, ss, vv = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
            if 10 / 360 <= hh <= 50 / 360 and ss > 0.3 and vv > 0.25:
                hh = (hh + hue / 360) % 1
                ss, vv = min(1, ss * sat), min(1, vv * val)
                out[y, x, :3] = [round(c * 255) for c in colorsys.hsv_to_rgb(hh, ss, vv)]
    return out


def tile(img: np.ndarray, k: int) -> Image.Image:
    im = Image.fromarray(img)
    bg = Image.new('RGBA', im.size, PAPER)
    bg.alpha_composite(im)
    return bg.resize((im.width * k, im.height * k), Image.NEAREST)


def parts_sheet(v: dict[str, list[tuple[str, np.ndarray]]]) -> None:
    k, cell = 3, 128 * 3 + 8
    cols = max(len(x) for x in v.values())
    out = Image.new('RGBA', (cols * cell, len(v) * (cell + 16)), PAPER)
    d = ImageDraw.Draw(out)
    for row, (slot, items) in enumerate(v.items()):
        for col, (name, img) in enumerate(items):
            only = load(BASE).copy()
            r = SLOTS[slot]
            only[r.y:r.y + r.h, r.x:r.x + r.w] = img[r.y:r.y + r.h, r.x:r.x + r.w]
            t = tile(only, k)
            ImageDraw.Draw(t).rectangle([r.x * k, r.y * k, (r.x + r.w) * k - 1, (r.y + r.h) * k - 1], outline=(220, 60, 60))
            out.alpha_composite(t, (col * cell, row * (cell + 16)))
            d.text((col * cell + 4, row * (cell + 16) + cell - 4), name, fill=(40, 40, 40))
    out.convert('RGB').save(REVIEW / 'kit-parts.png')


def lineup(v: dict[str, list[tuple[str, np.ndarray]]], n: int = 24, seed: int = 7) -> None:
    rng = random.Random(seed)
    k, cols = 2, 8
    cell = 128 * k
    out = Image.new('RGBA', (cols * cell, (n // cols) * cell), PAPER)
    for i in range(n):
        picks = {slot: rng.choice(items)[1] for slot, items in v.items()}
        img = recolour(compose(picks), *rng.choice(COATS))
        out.alpha_composite(tile(img, k), ((i % cols) * cell, (i // cols) * cell))
    out.convert('RGB').save(REVIEW / 'kit-lineup.png')


if __name__ == '__main__':
    v = variants()
    print({s: [n for n, _ in items] for s, items in v.items()})
    parts_sheet(v)
    lineup(v)
