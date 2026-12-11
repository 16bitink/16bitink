"""Build the art-slice assets from the raw PixelLab downloads.

    python3 tools/build.py

Reads raw/ and writes assets/:
- character strips (frames side by side, every animation aligned on the same feet
  and head point) + normal strips,
- rat eye masks (the bright eye pixels of each rat frame) for the eye glow,
- the level: the room's cell map auto-tiled with the corner-Wang cave tileset
  (dual grid, each tile randomly drawn as itself or as its mirrored twin), edges
  eroded into ragged rock, interiors faded toward dark, moss hanging off the lips,
  plus the matching normal map and level.json for collision,
- background crops (far arcade unit, mid pieces) and props, all with normals,
- the Spark effect sheets (PixelLab VFX exports).
Normal maps not made by PixelLab are derived here from the art: a rounded "pillow"
from the distance to the sprite edge plus the art's own light and dark as bumps.
"""
from __future__ import annotations

import json
import math
import os
import random
import shutil

import numpy as np
from PIL import Image

from decor import cracks, hang_moss, moss_ramp
from normals import normal_map

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RAW = os.path.join(ROOT, 'raw')
OUT = os.path.join(ROOT, 'assets')
TILE = 32

# The room: 60 x 17 cells of 32 px (1920 x 544). '#' rock, '.' air.
ROOM = [
    "############################################################",
    "############################################################",
    "########.....####....#######....#####.....######...#########",
    "####.............................###.................#######",
    "###...................................................######",
    "##.....................................................#####",
    "##......................................................####",
    "##......................................................####",
    "##.....######...........................................####",
    "##......####............................................####",
    "##......................................................####",
    "##..................#######.....############################",
    "##...................#####......############################",
    "##..............................############################",
    "############################################################",
    "############################################################",
    "############################################################",
]
assert all(len(r) == 60 for r in ROOM), [len(r) for r in ROOM]


def load(path):
    return Image.open(path).convert('RGBA')


def strip(frames):
    w, h = frames[0].size
    out = Image.new('RGBA', (w * len(frames), h))
    for i, f in enumerate(frames):
        out.paste(f, (i * w, 0))
    return out


def anim_frames(char_dir, anim):
    d = os.path.join(char_dir, 'Idle', 'animations', anim, 'west')
    return [load(os.path.join(d, f)) for f in sorted(os.listdir(d)) if f.endswith('.png')]


STRAY_MAX_PX = 40  # opaque specks this small and apart from the body are model artefacts (speed-line dashes)


def drop_strays(frame: Image.Image) -> Image.Image:
    """Clear small opaque islands (8-connected) that are not part of the main body."""
    a = np.asarray(frame).copy()
    solid = a[..., 3] > 0
    labels = np.zeros(solid.shape, np.int32)
    sizes = [0]
    h, w = solid.shape
    for y0, x0 in zip(*np.nonzero(solid)):
        if labels[y0, x0]:
            continue
        n = len(sizes)
        labels[y0, x0] = n
        stack, count = [(y0, x0)], 0
        while stack:
            y, x = stack.pop()
            count += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and solid[yy, xx] and not labels[yy, xx]:
                        labels[yy, xx] = n
                        stack.append((yy, xx))
        sizes.append(count)
    biggest = int(np.argmax(sizes))
    small = [i for i, c in enumerate(sizes) if i and i != biggest and c <= STRAY_MAX_PX]
    a[np.isin(labels, small)] = 0
    return Image.fromarray(a)


def clip_frames(who: str, folder: str, anim: str) -> list:
    segments = SOURCES.get((who, anim), [(anim, 0, None)])
    frames = [f for clip, a, b in segments for f in anim_frames(os.path.join(RAW, folder), clip)[a:b]]
    return [drop_strays(f) for f in frames] if who == 'flint' else frames


# who: (raw folder, animations, common frame size)
CHARACTERS = {
    'flint': ('flint90', ['idle', 'run', 'cast', 'roll', 'hurt', 'jump'], 192),
    'rat': ('rat3', ['walk', 'attack', 'hurt'], 112),
}
# game animation name -> PixelLab clip segments (clip, first, stop) it is cut from, where they differ.
# Phase 3: idle with the staff held at his side; the run is a 16-frame loop of two 8-frame cycles that
# both start on the same pose (runslow's frame 0 is run12's frame 2, uploaded as its start frame), so
# each cycle hands over to the other seamlessly and every other stride differs a little
SOURCES = {
    ('flint', 'idle'): [('idle2', 0, 8)],
    ('flint', 'run'): [('run12', 2, 10), ('runslow', 0, 8)],
}
# PixelLab normal maps (lite) of the aligned frames, one strip per pack; the build writes the GIFs
# it uploads (raw/flint_normals/pack*.gif) and uses the returned strips when they are there
NORMAL_PACKS = {'flint': [['idle', 'run', 'cast'], ['roll', 'hurt', 'jump']]}
NORMALS_DIR = os.path.join(RAW, 'flint_normals')
FEET_MARGIN = 14  # empty rows under the feet in every frame


def anchor(frame: Image.Image) -> tuple:
    """Feet row and head column of a frame: bottom of the opaque box, centre of its top 16 rows."""
    a = np.asarray(frame)[..., 3] > 0
    ys, xs = np.nonzero(a)
    top, bottom = ys.min(), ys.max()
    head = xs[ys < top + 16]
    return int(bottom), float(head.mean())


# clips whose in-canvas height change is motion the game already does with physics:
# each frame is re-seated on its own lowest pixel so the drawn feet stay on the body's feet
PER_FRAME_FEET = {'jump', 'run'}  # run: the run12 cycle dips its feet up to 10 px under the clip's start pose


def align(frames: list, size: int, ref: tuple, per_frame_feet: bool = False) -> list:
    """Re-seat every frame of one animation in a size x size canvas so its first frame's feet and head
    land where the idle's do (PixelLab sizes each clip's canvas around its own motion)."""
    feet, head = anchor(frames[0])
    feet_row = size - FEET_MARGIN if ref is None else ref[0]
    dx = round(size / 2 - head) if ref is None else round(ref[1] - head)
    out = []
    for f in frames:
        dy = feet_row - (anchor(f)[0] if per_frame_feet else feet)
        c = Image.new('RGBA', (size, size))
        paste_clip(c, f, dx, dy)
        out.append(c)
    return out


def body_box(frames: list) -> list:
    """Opaque box [x0, y0, x1, y1] of the first frame (the standing pose)."""
    return list(frames[0].getbbox())


def build_characters():
    meta = {}
    for who, (folder, anims, size) in CHARACTERS.items():
        ref = None
        clips = {}
        for anim in anims:
            frames = align(clip_frames(who, folder, anim), size, ref, anim in PER_FRAME_FEET)
            if ref is None:
                ref = anchor(frames[0])
                box = body_box(frames)
                meta[who] = {'size': size, 'feet': ref[0], 'head': round(ref[1]), 'box': box,
                             'body': [box[2] - box[0], box[3] - box[1]]}
            clips[anim] = frames
        if who == 'rat':
            # no idle clip was generated for the rat: its idle is the walk's first (reference) pose
            clips['idle'] = clips['walk'][:1]
        normals = pixellab_normals(who, clips)
        for anim, frames in clips.items():
            write_anim(who, anim, frames, meta, normals.get(anim))
    return meta


def pixellab_normals(who: str, clips: dict) -> dict:
    """Per-animation normal strips cut from the PixelLab normal packs, masked to each frame's
    opaque pixels. Writes the pack GIFs to upload; animations without a returned strip are skipped."""
    out = {}
    for i, pack in enumerate(NORMAL_PACKS.get(who, [])):
        frames = [f for anim in pack for f in clips[anim]]
        os.makedirs(NORMALS_DIR, exist_ok=True)
        write_gif(frames, os.path.join(NORMALS_DIR, f'pack{i}.gif'))
        path = os.path.join(NORMALS_DIR, f'pack{i}_n.png')
        if not os.path.exists(path):
            continue
        n = load(path)
        w = frames[0].width
        assert n.width == w * len(frames), f'{path}: {n.width // w} frames, expected {len(frames)}'
        k = 0
        for anim in pack:
            cut = []
            for f in clips[anim]:
                tile = np.asarray(n.crop((k * w, 0, (k + 1) * w, n.height))).copy()
                tile[..., 3] = np.where(np.asarray(f)[..., 3] > 0, 255, 0)
                tile[tile[..., 3] == 0] = 0
                cut.append(Image.fromarray(tile))
                k += 1
            out[anim] = strip(cut)
    return out


def write_gif(frames: list, path: str) -> None:
    """Frames as an animated GIF for the normal-map upload: one shared palette (so the transparent
    index means the same in every frame), 1-bit alpha, every frame kept."""
    key = (255, 0, 255)
    keyed = []
    for f in frames:
        a = np.asarray(f).copy()
        a[a[..., 3] < 128] = (*key, 255)
        keyed.append(Image.fromarray(a[..., :3].copy()))
    sheet = Image.new('RGB', (frames[0].width * len(frames), frames[0].height))
    for i, k in enumerate(keyed):
        sheet.paste(k, (i * frames[0].width, 0))
    pal = sheet.quantize(255, dither=Image.Dither.NONE)
    idx = [tuple(pal.getpalette()[i * 3:i * 3 + 3]) for i in range(255)].index(key)
    quant = [k.quantize(palette=pal, dither=Image.Dither.NONE) for k in keyed]
    for q, f in zip(quant, frames):  # the key must land exactly on the transparent pixels
        assert ((np.asarray(q) == idx) == (np.asarray(f)[..., 3] < 128)).all(), 'palette merged the key colour'
    quant[0].save(path, save_all=True, append_images=quant[1:], duration=100, loop=0, disposal=2,
                  optimize=False, transparency=idx)


def write_anim(who: str, anim: str, frames: list, meta: dict, nmap: Image.Image | None = None) -> None:
    s = strip(frames)
    s.save(os.path.join(OUT, f'{who}_{anim}.png'))
    if nmap is None:
        nmap = normal_map(s, round_px=5, round_amt=1.0, detail=0.7, frame_w=frames[0].width)
    nmap.save(os.path.join(OUT, f'{who}_{anim}_n.png'))
    if who == 'rat':
        eyes_mask(s).save(os.path.join(OUT, f'rat_{anim}_eyes.png'))
    meta[f'{who}_{anim}'] = {'frames': len(frames), 'w': frames[0].width, 'h': frames[0].height}
    if who == 'flint':
        meta[f'{who}_{anim}']['glow'] = [glow_point(f) for f in frames]


def glow_point(frame: Image.Image) -> list:
    """Centre of the belt lantern's warm pixels in a frame (canvas px), or the canvas middle.
    The staff orb glows too; it sits higher, so only warm pixels below the body's upper 40% count."""
    a = np.asarray(frame).astype(np.int32)
    m = (a[..., 3] > 0) & (a[..., 0] > 235) & (a[..., 1] > 170) & (a[..., 2] < 140)
    oy = np.nonzero(a[..., 3] > 0)[0]
    if len(oy):
        m[: int(oy.min() + (oy.max() - oy.min()) * 0.4)] = False
    ys, xs = np.nonzero(m)
    if len(xs) == 0:
        return [frame.width // 2, frame.height // 2]
    return [int(round(xs.mean())), int(round(ys.mean()))]


def eyes_mask(img):
    """Keep only the rat's light eye pixels (pale violet-white) as a glow source."""
    a = np.asarray(img).astype(np.int32)
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    lum = (r * 3 + g * 6 + b) / 10
    keep = (al > 0) & (lum > 150) & (b > 190) & (r > 140) & (r < 245)
    out = np.zeros_like(a)
    out[keep] = a[keep]
    return Image.fromarray(out.astype(np.uint8))


# ---------------------------------------------------------------- level
TILESET = 'tileset2'  # dark slate with a teal moss lip (v1 'tileset' had a pale, snowy cap)


def wang_tiles(name: str) -> dict:
    meta = json.load(open(os.path.join(RAW, f'{name}_meta.json')))
    sheet = load(os.path.join(RAW, f'{name}.png'))
    tiles = {}
    for t in meta['tileset_data']['tiles']:
        bb = t['bounding_box']
        idx = int(t['name'].split('_')[1])
        tiles[idx] = sheet.crop((bb['x'], bb['y'], bb['x'] + bb['width'], bb['y'] + bb['height']))
    return tiles


def mirror_index(idx: int) -> int:
    """The Wang index of a tile flipped left-right: NW<->NE (8<->4), SW<->SE (2<->1)."""
    return ((idx & 8) >> 1) | ((idx & 4) << 1) | ((idx & 2) >> 1) | ((idx & 1) << 1)


def solid(cx, cy):
    if cy < 0 or cx < 0 or cx >= 60:
        return True
    if cy >= len(ROOM):
        return True
    return ROOM[cy][cx] == '#'


def compose(tiles: dict, seed: int = 5) -> Image.Image:
    """Dual grid: display tile (i, j) sits at (i*32-16, j*32-16); its corners are the 4 cells around it.
    Wang index bits mark AIR corners: NW 8, NE 4, SW 2, SE 1. Each placement is drawn either as its own
    tile or as the left-right mirror of its twin, so the same 32 px pattern does not repeat in a row."""
    rnd = random.Random(seed)
    W, H = 60 * TILE, len(ROOM) * TILE
    img = Image.new('RGBA', (W, H))
    for j in range(len(ROOM) + 1):
        for i in range(61):
            nw, ne = solid(i - 1, j - 1), solid(i, j - 1)
            sw, se = solid(i - 1, j), solid(i, j)
            idx = (0 if nw else 8) | (0 if ne else 4) | (0 if sw else 2) | (0 if se else 1)
            if idx == 15:
                continue
            tile = tiles[idx]
            if rnd.random() < 0.5:
                tile = tiles[mirror_index(idx)].transpose(Image.FLIP_LEFT_RIGHT)
            paste_clip(img, tile, i * TILE - 16, j * TILE - 16)
    return img


def paste_clip(dst: Image.Image, src: Image.Image, x: int, y: int) -> None:
    """alpha_composite that accepts a negative offset and clips at the right/bottom edge."""
    sx, sy = max(0, -x), max(0, -y)
    ex = min(src.width, dst.width - x)
    ey = min(src.height, dst.height - y)
    if ex <= sx or ey <= sy:
        return
    dst.alpha_composite(src.crop((sx, sy, ex, ey)), (x + sx, y + sy))


def noise1d(n, seed, scales=((24, 1.0), (9, 0.55), (3, 0.3))):
    rnd = random.Random(seed)
    out = np.zeros(n)
    for period, amp in scales:
        pts = [rnd.random() for _ in range(n // period + 3)]
        for x in range(n):
            k, f = divmod(x / period, 1)
            k = int(k)
            t = f * f * (3 - 2 * f)
            out[x] += amp * (pts[k] * (1 - t) + pts[k + 1] * t)
    out -= out.min()
    return out / max(out.max(), 1e-6)


def ragged_mask(alpha):
    """Erode the rock boundary by noisy depths so edges read as carved rock, not tiles."""
    solid_px = alpha > 0
    H, W = solid_px.shape
    keep = solid_px.copy()
    # depth fields per side (px): tops stay walkable, undersides get jagged, walls rough
    chunky = ((28, 1.0), (11, 0.5))
    top = (noise1d(W, 1, ((22, 1.0), (9, 0.4))) * 3).astype(int)
    bottom = (np.round(noise1d(W, 2, ((18, 1.0), (7, 0.7))) ** 1.5 * 9) * 2).astype(int)
    left = (np.round(noise1d(H, 3, chunky) * 5) * 2).astype(int)
    right = (np.round(noise1d(H, 4, chunky) * 5) * 2).astype(int)
    air_above = np.zeros_like(solid_px); air_above[1:] = ~solid_px[:-1]
    air_below = np.zeros_like(solid_px); air_below[:-1] = ~solid_px[1:]
    air_left = np.zeros_like(solid_px); air_left[:, 1:] = ~solid_px[:, :-1]
    air_right = np.zeros_like(solid_px); air_right[:, :-1] = ~solid_px[:, 1:]
    for y, x in zip(*np.nonzero(solid_px & air_above)):
        keep[y:y + top[x], x] = False
    for y, x in zip(*np.nonzero(solid_px & air_below)):
        d = bottom[x]
        keep[max(0, y - d + 1):y + 1, x] = False
    for y, x in zip(*np.nonzero(solid_px & air_left)):
        keep[y, x:x + left[y]] = False
    for y, x in zip(*np.nonzero(solid_px & air_right)):
        d = right[y]
        keep[y, max(0, x - d + 1):x + 1] = False
    return keep


def distance_to_air(mask, limit=64):
    """Chebyshev distance (px) from each rock pixel to the nearest air pixel, capped."""
    dist = np.full(mask.shape, limit, dtype=np.int32)
    cur = ~mask
    dist[cur] = 0
    reach = cur.copy()
    for d in range(1, limit):
        grown = reach.copy()
        grown[1:] |= reach[:-1]; grown[:-1] |= reach[1:]
        grown[:, 1:] |= reach[:, :-1]; grown[:, :-1] |= reach[:, 1:]
        new = grown & ~reach
        dist[new] = d
        reach = grown
    return dist


def teal_shift(rgba: np.ndarray) -> np.ndarray:
    """Pull the tileset's grass-green moss toward the slice's ink-teal (blue rises toward green)."""
    out = rgba.astype(np.float32).copy()
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    green = (g > r + 8) & (g > b)
    out[..., 2] = np.where(green, b + (g - b) * 0.8, b)
    out[..., 1] = np.where(green, g * 0.92, g)
    return out


def build_level():
    tiles = {k: Image.fromarray(teal_shift(np.asarray(t)).astype(np.uint8)) for k, t in wang_tiles(TILESET).items()}
    colour = compose(tiles)
    a = np.asarray(colour).astype(np.float32)
    keep = ragged_mask(a[..., 3] > 0)
    a[..., 3] = np.where(keep, 255, 0)
    dist = distance_to_air(keep, 96)
    cracks(a, dist)
    # interiors fall off toward dark, but slowly: the floor body keeps readable stone under the play line
    fade = np.clip(1.0 - (dist - 22) / 90.0, 0.0, 1.0)
    fade = 0.22 + 0.78 * fade ** 1.2
    a[..., :3] *= fade[..., None]
    deep = (1 - fade)[..., None]
    a[..., :3] = a[..., :3] * (1 - 0.4 * deep) + np.array([10, 14, 26]) * 0.4 * deep
    sheet = teal_shift(np.asarray(load(os.path.join(RAW, f'{TILESET}.png'))))
    hang_moss(a, moss_ramp(sheet))
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    out.save(os.path.join(OUT, 'level.png'))
    normal_map(out, round_px=7, round_amt=1.0, detail=0.9).save(os.path.join(OUT, 'level_n.png'))
    json.dump({'tile': TILE, 'rows': ROOM}, open(os.path.join(OUT, 'level.json'), 'w'))


# ---------------------------------------------------------------- backgrounds and props
PROPS = ['candles', 'candle', 'crate', 'books', 'spellbook', 'inkpot', 'barrel', 'birdcage',
         'chain', 'roots', 'scrolls', 'lamp', 'runestone', 'stool', 'crystals', 'sack']


def build_backgrounds():
    arc = load(os.path.join(RAW, 'arcade.png')).crop((129, 0, 380, 212))
    arc.save(os.path.join(OUT, 'far_arcade.png'))
    narc = os.path.join(RAW, 'normals', 'arcade.png')
    if os.path.exists(narc):
        load(narc).crop((129, 0, 380, 212)).save(os.path.join(OUT, 'far_arcade_n.png'))
    for name in ('cellgate', 'runedoor', 'niche', 'pillar', 'bookshelf', 'cage', 'rockspire'):
        src = os.path.join(RAW, f'{name}.png')
        img = load(src)
        if name in ('cellgate', 'runedoor'):
            img = img.crop((0, 0, 192, 236))  # drop the floor strip
        img.save(os.path.join(OUT, f'{name}.png'))
        n = os.path.join(RAW, 'normals', f'{name}.png')
        if os.path.exists(n):
            nimg = load(n)
            if name == 'cellgate':
                nimg = nimg.crop((0, 0, 192, 236))
            nimg.save(os.path.join(OUT, f'{name}_n.png'))
        else:
            normal_map(img, round_px=8, round_amt=0.8, detail=1.0).save(os.path.join(OUT, f'{name}_n.png'))
    nprops = load(os.path.join(RAW, 'normals', 'props.png'))
    for i, name in enumerate(PROPS):
        shutil.copy(os.path.join(RAW, 'props', f'{name}.png'), os.path.join(OUT, f'prop_{name}.png'))
        nprops.crop((i * 48, 0, i * 48 + 48, 48)).save(os.path.join(OUT, f'prop_{name}_n.png'))


def build_vfx():
    """The Spark: PixelLab VFX exports (sheet + JSON) re-laid as one-row strips."""
    for name in ('bolt', 'hit'):
        sheet = load(os.path.join(RAW, 'vfx', f'inkshadow-spark-{name}.png'))
        info = json.load(open(os.path.join(RAW, 'vfx', f'inkshadow-spark-{name}.json')))
        frames = [sheet.crop((f['frame']['x'], f['frame']['y'], f['frame']['x'] + f['frame']['w'],
                              f['frame']['y'] + f['frame']['h'])) for f in info['frames']]
        strip(frames).save(os.path.join(OUT, f'spark_{name}.png'))
        pivot = info['frames'][0].get('pivot', {'x': 0.5, 'y': 0.5})
        yield f'spark_{name}', {'frames': len(frames), 'w': frames[0].width, 'h': frames[0].height,
                                'pivot': [pivot['x'], pivot['y']],
                                'ms': [f.get('duration', 80) for f in info['frames']]}


def main():
    os.makedirs(OUT, exist_ok=True)
    meta = build_characters()
    build_level()
    build_backgrounds()
    meta.update(dict(build_vfx()))
    font = os.path.join(ROOT, '..', 'art-test', 'ark-pixel-12.otf')
    if os.path.exists(font):
        shutil.copy(font, os.path.join(OUT, 'ark-pixel-12.otf'))
    meta['bbox'] = {
        f[:-4]: list(load(os.path.join(OUT, f)).getbbox() or (0, 0, 1, 1))
        for f in sorted(os.listdir(OUT))
        if f.endswith('.png') and not f.endswith('_n.png') and not f.startswith(('flint_', 'rat_', 'level', 'spark_'))
    }
    json.dump(meta, open(os.path.join(OUT, 'anims.json'), 'w'), indent=1)
    print('built', len(os.listdir(OUT)), 'files')


if __name__ == '__main__':
    main()
