"""Cuts the InkCell chapter 1 art (ElevenLabs flow WFFLlcWX6bm3sGNR0Tx9, InkFish style reference) into src/art/img/.
  python3 dev/art/build_art.py      (from games/inkcell)
Sheets in dev/art/sheets/: whirly.png (2x2 idle/pulling/tired/defeated), depth.png (3x2 microbes), tile-raw.png (water paper),
edge.png (meniscus strip on top, dry glass below), menu.png (title painting). Writes manifest.json next to the images.
Chapters 2-5 (same flow): zoe/mossy/hydra/daff.png (2x2 boss sheets), depth-<chapter>.png (2x2), tile-<chapter>.png (water paper),
ch1..ch5.png (chapter paintings), ending.png."""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
SHEETS = HERE / 'sheets'
OUT = HERE.parent.parent / 'src' / 'art' / 'img'
INK = np.array([27, 26, 31], float)
MANIFEST = {}


def load(name):
    return np.asarray(Image.open(SHEETS / name).convert('RGB')).astype(float)


def paper(a):
    return np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), axis=0)


def dilate(m, r):
    return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(2 * r + 1))) > 0


def label(m):
    """Connected components, 8-neighbour, by scipy-free union via iterative min-propagation on a downscaled-free grid."""
    from collections import deque
    lab = np.zeros(m.shape, np.int32)
    n = 0
    h, w = m.shape
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        n += 1
        lab[y0, x0] = n
        q = deque([(y0, x0)])
        while q:
            y, x = q.popleft()
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n
                        q.append((yy, xx))
    return lab, n


def object_mask(a, dist=30):
    return np.abs(a - paper(a)).sum(2) > dist


def fill_holes(mask):
    """Opaque inside: paper-coloured gaps not reachable from the border (flood through open lash gaps) are kept."""
    free = ~mask
    reg = np.zeros_like(free)
    reg[0, :], reg[-1, :], reg[:, 0], reg[:, -1] = free[0, :], free[-1, :], free[:, 0], free[:, -1]
    while True:
        g = reg.copy()
        g[1:, :] |= reg[:-1, :]; g[:-1, :] |= reg[1:, :]; g[:, 1:] |= reg[:, :-1]; g[:, :-1] |= reg[:, 1:]
        g &= free
        if (g == reg).all():
            return ~reg
        reg = g


def cut_cells(a, cols, rows, bridge=5, min_area=150, fill=False):
    """-> list (row-major) of boolean masks, one per grid cell (parts of one item bridged together)."""
    h, w = a.shape[:2]
    mask = object_mask(a)
    lab, n = label(dilate(mask, bridge))
    cells = [np.zeros_like(mask) for _ in range(cols * rows)]
    for l in range(1, n + 1):
        comp = (lab == l) & mask
        if comp.sum() < min_area:
            continue
        ys, xs = np.nonzero(comp)
        c, r = min(int(xs.mean() / w * cols), cols - 1), min(int(ys.mean() / h * rows), rows - 1)
        cells[r * cols + c] |= comp
    if fill:
        cells = [fill_holes(dilate(m, 2)) & dilate(m, 3) | m if False else fill_holes(dilate(m, 1)) for m in cells]
    return cells


def soft_alpha(m, erode=1, blur=0.8):
    al = Image.fromarray(m.astype(np.uint8) * 255)
    for _ in range(erode):
        al = al.filter(ImageFilter.MinFilter(3))
    return np.asarray(al.filter(ImageFilter.GaussianBlur(blur))).astype(float)


def crop_rgba(a, alpha):
    ys, xs = np.nonzero(alpha > 8)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return Image.fromarray(np.dstack([a[y0:y1, x0:x1], alpha[y0:y1, x0:x1]]).astype(np.uint8), 'RGBA')


def save(im, key, anchor, ext='png', **kw):
    OUT.mkdir(parents=True, exist_ok=True)
    f = f'{key}.{ext}'
    if ext == 'webp':
        im.convert('RGB').save(OUT / f, 'WEBP', quality=88, method=6)
    else:
        im.save(OUT / f, optimize=True)
    MANIFEST[key] = {'file': f, 'width': im.width, 'height': im.height, 'anchor': anchor, **kw}


def whirly():
    a = load('whirly.png')
    names = ['whirly-idle', 'whirly-pulling', 'whirly-tired', 'whirly-defeated']
    ims = []
    for m in cut_cells(a, 2, 2, bridge=6, fill=True):
        ims.append(crop_rgba(a, soft_alpha(m)))
    s = 720 / max(i.height for i in ims)       # one scale for every pose (idle = 360 px tall at 1x)
    ims = [i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS) for i in ims]
    H = max(i.height for i in ims)
    foots = []
    for im in ims:  # x of the foot (lowest tenth) in each pose
        al = np.asarray(im)[:, :, 3] > 128
        low = np.nonzero(al[int(im.height * .9):].any(axis=0))[0]
        foots.append((low.min() + low.max()) / 2)
    half = max(max(f, im.width - f) for f, im in zip(foots, ims)) + 4
    W = int(round(half * 2))
    for n, im, foot in zip(names, ims, foots):
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        c.alpha_composite(im, (round(W / 2 - foot), H - im.height))
        save(c, n, {'x': 0.5, 'y': 1.0}, note='anchor = foot; 2x of 360 px tall')


def depth():
    a = load('depth.png')
    names = ['depth-paramecium', 'depth-rotifer', 'depth-waterflea', 'depth-copepod', 'depth-hydra', 'depth-vorticella']
    for n, m in zip(names, cut_cells(a, 3, 2, bridge=4, min_area=80)):
        dark = np.clip((paper(a).sum() - a.sum(2)) / (paper(a).sum() - INK.sum()), 0, 1)
        # soft body fill (so a blur reads as a shape) + the ink on top; the colour is ink, the game tints it
        filled = dilate(m, 6)
        body = soft_alpha(filled, erode=7, blur=3) / 255 * 0.30
        alpha = np.clip(np.maximum(body, np.clip(dark * 1.5, 0, 1)) * (filled | m), 0, 1) * 255
        rgb = np.tile(INK, (*a.shape[:2], 1))
        im = crop_rgba(rgb, alpha)
        s = min(1.0, 512 / max(im.size))
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        save(im, n, {'x': 0.5, 'y': 0.5}, note='single ink colour, alpha only: tint and blur in game')




def wrap_tile(a, x0, y0, nw, nh, ow, oh):
    r = a[y0:y0 + nh + oh, x0:x0 + nw + ow]
    tx = (np.arange(ow) / ow)[None, :, None]
    ty = (np.arange(oh) / oh)[:, None, None]
    # blend horizontally first on all rows, then vertically
    h = r[:, :nw].copy()
    h[:, :ow] = r[:, :ow] * tx + r[:, nw:nw + ow] * (1 - tx)
    v = h[:nh].copy()
    v[:oh] = h[:oh] * ty + h[nh:nh + oh] * (1 - ty)
    return v


def tile():
    a = load('tile-raw.png')
    t = wrap_tile(a, 0, 0, 512, 512, 128, 128)
    im = Image.fromarray(t.astype(np.uint8), 'RGB')
    save(im, 'water-tile', {'x': 0, 'y': 0}, ext='png', tile=True)
    four = Image.new('RGB', (1024, 1024))
    for i in range(2):
        for j in range(2):
            four.paste(im, (i * 512, j * 512))
    four.save(HERE / 'sheets' / 'water-tile-2x2-check.png')


def edge_and_glass():
    a = load('edge.png')
    pap = paper(a)
    # meniscus strip: native rows 120-280, mirrored once so the ends meet, then scaled to 2048 x 128
    band = a[120:280]
    strip = np.concatenate([band, band[:, ::-1]], axis=1)
    dist = np.abs(strip - pap).sum(2)
    alpha = np.clip((dist - 14) / 70, 0, 1) * 255
    alpha = np.asarray(Image.fromarray(alpha.astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6)))
    rgba = Image.fromarray(np.dstack([strip, alpha]).astype(np.uint8), 'RGBA').resize((2048, 128), Image.LANCZOS)
    ink_rows = (np.asarray(rgba)[:, :, :3].sum(2) < 200) & (np.asarray(rgba)[:, :, 3] > 200)
    line_y = float(np.nonzero(ink_rows.any(axis=1))[0].mean()) / 128
    save(rgba, 'drop-edge', {'x': 0, 'y': round(line_y, 3)}, note='meniscus line at anchor y; water side is below; tiles horizontally (mirrored loop)')
    g = wrap_tile(a, 0, 430, 1024, 192, 256, 58)
    save(Image.fromarray(g.astype(np.uint8), 'RGB'), 'dry-glass', {'x': 0, 'y': 0}, tile=True)
    edge = Image.new('RGB', (2048, 128), tuple(int(v) for v in pap))
    edge.paste(rgba, (0, 0), rgba)
    edge.save(HERE / 'sheets' / 'drop-edge-check.png')


def menu():
    im = Image.open(SHEETS / 'menu.png').convert('RGB').resize((1600, 900), Image.LANCZOS)
    save(im, 'menu-title', {'x': 0.5, 'y': 0.5}, ext='webp', note='no text; title lettering is added by the game, upper-left is empty paper')


# ---------------------------------------------------------------- chapters 2-5
def char_sheet(sheet, names, anchor, note, max_scale=2.5, bridge=8):
    """2x2 character sheet -> one canvas size per character, one scale for every pose.
    anchor 'foot': x of the lowest tenth, bottom edge (Whirly); 'center': bbox centre (floating bosses)."""
    a = load(sheet)
    ims = [crop_rgba(a, soft_alpha(m)) for m in cut_cells(a, 2, 2, bridge=bridge, min_area=60, fill=True)]
    s = min(720 / max(i.height for i in ims), max_scale)
    ims = [i.resize((round(i.width * s), round(i.height * s)), Image.LANCZOS) for i in ims]
    H = max(i.height for i in ims)
    if anchor == 'foot':
        xs = []
        for im in ims:
            al = np.asarray(im)[:, :, 3] > 128
            low = np.nonzero(al[int(im.height * .9):].any(axis=0))[0]
            xs.append((low.min() + low.max()) / 2)
    else:
        xs = [im.width / 2 for im in ims]
    W = int(round(max(max(f, im.width - f) for f, im in zip(xs, ims)) * 2)) + 8
    for n, im, x in zip(names, ims, xs):
        c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        c.alpha_composite(im, (round(W / 2 - x), H - im.height if anchor == 'foot' else (H - im.height) // 2))
        save(c, n, {'x': 0.5, 'y': 1.0 if anchor == 'foot' else 0.5}, note=note)


def bosses():
    char_sheet('zoe.png', ['zoe-idle', 'zoe-charging', 'zoe-dizzy', 'zoe-defeated'], 'center', 'Captain Zoe; anchor = body centre; faces right')
    char_sheet('mossy.png', ['mossy-walking', 'mossy-slurping', 'mossy-coughing', 'mossy-tun'], 'foot', 'Mossy; anchor = feet; faces right; 2.5x of source')
    char_sheet('hydra.png', ['hydra-idle', 'hydra-sweeping', 'hydra-curled', 'hydra-defeated'], 'foot', 'Hydra; anchor = foot disc (rooted)')
    char_sheet('daff.png', ['daff-idle', 'daff-sweeping', 'daff-jumping', 'daff-defeated'], 'center', 'Big Daff; anchor = body centre; faces right')


def depth_set(chapter, names):
    a = load(f'depth-{chapter}.png')
    dark_all = np.clip((paper(a).sum() - a.sum(2)) / (paper(a).sum() - INK.sum()), 0, 1)
    for n, m in zip(names, cut_cells(a, 2, 2, bridge=4, min_area=80)):
        filled = dilate(m, 6)
        body = soft_alpha(filled, erode=7, blur=3) / 255 * 0.30
        alpha = np.clip(np.maximum(body, np.clip(dark_all * 1.5, 0, 1)) * (filled | m), 0, 1) * 255
        im = crop_rgba(np.tile(INK, (*a.shape[:2], 1)), alpha)
        s = min(1.0, 512 / max(im.size))
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
        save(im, f'depth-{chapter}-{n}', {'x': 0.5, 'y': 0.5}, note='single ink colour, alpha only: tint and blur in game')


def chapter_depths():
    depth_set('tidepool', ['zoea', 'nauplius', 'combjelly', 'diatoms'])
    depth_set('hotspring', ['tardigrade', 'vorticella', 'sulfur', 'stentor'])
    depth_set('winterpond', ['hydra', 'heliozoa', 'euglena', 'ice'])
    depth_set('oldlake', ['daphnia', 'volvox', 'copepod', 'fry'])


def chapter_tiles():
    def check(im, name):
        four = Image.new('RGB', (1024, 1024))
        for i in range(2):
            for j in range(2):
                four.paste(im, (i * 512, j * 512))
        four.save(SHEETS / f'{name}-2x2-check.png')
    for ch in ['tidepool', 'hotspring', 'winterpond', 'oldlake']:
        t = wrap_tile(load(f'tile-{ch}.png'), 0, 0, 512, 512, 128, 128)
        im = Image.fromarray(t.astype(np.uint8), 'RGB')
        save(im, f'water-{ch}', {'x': 0, 'y': 0}, tile=True)
        check(im, f'water-{ch}')
        if ch == 'tidepool':  # night variant derived from the day tile: deep blue-black, same stipple
            night = np.clip(t * np.array([0.26, 0.36, 0.56]), 0, 255)
            nim = Image.fromarray(night.astype(np.uint8), 'RGB')
            save(nim, 'water-tidepool-night', {'x': 0, 'y': 0}, tile=True, note='derived from water-tidepool')
            check(nim, 'water-tidepool-night')


def paintings():
    for i in range(1, 6):
        im = Image.open(SHEETS / f'ch{i}.png').convert('RGB').resize((1200, 675), Image.LANCZOS)
        save(im, f'chapter-{i}', {'x': 0.5, 'y': 0.5}, ext='webp', note='chapter map painting, no text')
    im = Image.open(SHEETS / 'ending.png').convert('RGB').resize((1600, 900), Image.LANCZOS)
    save(im, 'ending', {'x': 0.5, 'y': 0.5}, ext='webp', note='ending painting, no text; cells -> fish fry swimming right')


if __name__ == '__main__':
    whirly(); depth(); tile(); edge_and_glass(); menu()
    bosses(); chapter_depths(); chapter_tiles(); paintings()
    (OUT / 'manifest.json').write_text(json.dumps(MANIFEST, indent=2))
    for k, v in MANIFEST.items():
        print(k, v['file'], v['width'], v['height'])
