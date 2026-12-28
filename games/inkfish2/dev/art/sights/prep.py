"""The landmarks of the open sea: python3 -I prep.py <out folder> [<sheet>...]. Three sheets of six landmarks, then the four ancient gates and their rune stones, cut out of white like the plants of dev/art/ice/prep.py. Needs Pillow, numpy and cwebp."""
import sys, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; only = sys.argv[2:]; sys.argv = ['', '.', here, out, out]
spec = importlib.util.spec_from_file_location('ice', os.path.join(here, '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
SHEETS = {'sheet1': ('shell', 'arch', 'gems', 'cradle', 'snailhouse', 'castle'), 'sheet2': ('stump', 'mushrooms', 'ring', 'boat', 'wave', 'geode'), 'sheet3': ('spire', 'star', 'organ', 'throne', 'clock', 'fountain'),
          'gates': ('gate_reef', 'gate_forest', 'gate_ice', 'gate_city'), 'runes': ('rune_reef', 'rune_forest', 'rune_ice', 'rune_city')}
def opening(a, x, y):  # the white inside a ring only: snow on the stone is white too
    m = Image.fromarray(np.where(np.asarray(a) > 244, 255, 0).astype(np.uint8)).copy(); ImageDraw.floodfill(m, (x, y), 128)
    hole = Image.fromarray(np.where(np.asarray(m) == 128, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8))
    return 1-np.asarray(hole, dtype=float)/255
for sheet, names in SHEETS.items():
    im = Image.open(f'{here}/{sheet}.png').convert('RGB')
    a0 = np.asarray(im).min(-1) < 232; rows = a0[330:380].sum(1); split = 330 + int(np.argmin(rows))
    row = len(names)//2; cols = [0, 440, 850, 1280] if row == 3 else [0, 640, 1280]
    if only and sheet not in only: continue
    for i, n in enumerate(names):
        cx = i % row
        c = im.crop((cols[cx], split if i >= row else 0, cols[cx+1], 720 if i >= row else split)); c = ImageOps.expand(c, 4, 'white'); rgb, a = ice.cut(c, True)
        # Holes with sky in them, as in the arch and the ring.
        a = np.minimum(a, np.where(rgb.min(-1) > 244, 0, 1)) if n in ('arch', 'ring', 'fountain') else a
        if n.startswith('gate_'): a = np.minimum(a, opening(np.asarray(c).min(-1), (348 if cx == 0 else 289), 154))
        yy, xx = np.where(a > .5); b = (max(xx.min()-4, 0), max(yy.min()-4, 0), min(xx.max()+4, c.width), min(yy.max()+1, c.height))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]
        img = ice.rgba(ice.bleed(rgb, a), a).resize((512, 512), Image.LANCZOS)
        A = np.asarray(img, dtype=float); z = ice.gauss(A[..., 3]/255, 26)*50
        ice.save(img, 'sight_'+n, 88); ice.save(ice.normals(z, A[..., :3].mean(-1), .05), f'sight_{n}_n', 84); print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
