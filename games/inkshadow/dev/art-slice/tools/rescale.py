"""Rescale a pixel-art sprite by a non-integer factor with a majority vote per output pixel.

    python3 tools/rescale.py src.png out.png target_height canvas feet_row centre_x

Upscales 8x nearest, then each output pixel takes the most common opaque colour of the
source cells it covers (transparent if most of it is empty). Used only to make a start
pose for PixelLab, which redraws every animation frame on a clean grid.
"""
import sys
from collections import Counter

from PIL import Image


def rescale(img: Image.Image, factor: float) -> Image.Image:
    up = 8
    big = img.resize((img.width * up, img.height * up), Image.NEAREST)
    w, h = round(img.width * factor), round(img.height * factor)
    cell = up / factor
    out = Image.new('RGBA', (w, h))
    px = big.load()
    for oy in range(h):
        for ox in range(w):
            x0, y0 = int(ox * cell), int(oy * cell)
            x1, y1 = max(x0 + 1, int((ox + 1) * cell)), max(y0 + 1, int((oy + 1) * cell))
            votes = Counter(px[x, y] for y in range(y0, min(y1, big.height)) for x in range(x0, min(x1, big.width)))
            solid = sum(n for c, n in votes.items() if c[3] > 0)
            total = sum(votes.values())
            if solid * 2 < total:
                continue
            colour = max(((c, n) for c, n in votes.items() if c[3] > 0), key=lambda t: t[1])[0]
            out.putpixel((ox, oy), colour)
    return out


def main() -> None:
    src, dst, target_h, canvas, feet, cx = sys.argv[1], sys.argv[2], *map(int, sys.argv[3:7])
    img = Image.open(src).convert('RGBA')
    img = img.crop(img.getbbox())
    small = rescale(img, target_h / img.height)
    out = Image.new('RGBA', (canvas, canvas))
    out.alpha_composite(small, (cx - small.width // 2, feet - small.height))
    out.save(dst)
    print(dst, small.size)


if __name__ == '__main__':
    main()
