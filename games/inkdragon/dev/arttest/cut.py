"""Cuts the picked sheets (transparent PNGs) into single figures in cut/.
Each figure = a connected blob of ink (alpha), with small loose bits (embers, whiskers) joined to the nearest big blob.
Bodies are numbered left to right; parts split into the top row (bud) and bottom row (full), left to right.
  python3 cut.py"""
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).parent
OUT = HERE / 'cut'
PICKS = {'cat': 'cat-1.png', 'frog': 'frog-4.png', 'parts': 'parts-1.png'}
PART_NAMES = ['horns', 'flame', 'wings', 'ice']


def label(mask):
    """4-connected labels of a bool mask (0 = empty), breadth-first."""
    h, w = mask.shape
    lab = np.zeros((h, w), dtype=np.int32)
    n = 0
    for y0, x0 in zip(*np.where(mask)):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    q.append((yy, xx))
    return lab, n


def dilate(mask, r):
    im = Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * r + 1))
    return np.array(im) > 0


def figures(a, count):
    """The `count` biggest blobs as (centre, cropped RGBA), loose bits joined to the nearest one."""
    mask = a[:, :, 3] > 20
    lab, n = label(dilate(mask, 3))
    lab = np.where(mask, lab, 0)
    sizes = np.bincount(lab.ravel(), minlength=n + 1)
    sizes[0] = 0
    big = [int(b) for b in np.argsort(sizes)[::-1][:count]]

    def centre(i):
        ys, xs = np.where(lab == i)
        return ys.mean(), xs.mean()

    cents = {b: centre(b) for b in big}
    owner = lab.copy()
    for i in range(1, n + 1):
        if i in big or sizes[i] == 0:
            continue
        cy, cx = centre(i)
        owner[lab == i] = min(big, key=lambda b: (cents[b][0] - cy) ** 2 + (cents[b][1] - cx) ** 2)
    out = []
    for b in big:
        sel = owner == b
        ys, xs = np.where(sel)
        piece = a.copy()
        piece[~sel] = 0
        out.append((cents[b], piece[ys.min():ys.max() + 1, xs.min():xs.max() + 1]))
    return out


def load(sheet):
    return np.array(Image.open(HERE / 'raw' / sheet).convert('RGBA'))


def bodies(name):
    figs = sorted(figures(load(PICKS[name]), 4), key=lambda f: f[0][1])
    for i, (_, p) in enumerate(figs):
        Image.fromarray(p).save(OUT / f'{name}-{i + 1}.png')


def parts():
    figs = figures(load(PICKS['parts']), 8)
    mid = np.median([c[0] for c, _ in figs])
    for size, row in (('bud', [f for f in figs if f[0][0] < mid]), ('full', [f for f in figs if f[0][0] >= mid])):
        for n, (_, p) in zip(PART_NAMES, sorted(row, key=lambda f: f[0][1])):
            Image.fromarray(p).save(OUT / f'{n}-{size}.png')


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    for f in OUT.glob('*.png'):
        f.unlink()
    bodies('cat')
    bodies('frog')
    parts()
    for f in sorted(OUT.glob('*.png')):
        print(f.name, Image.open(f).size)
