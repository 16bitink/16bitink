"""The characters of the open sea and what they miss: python3 -I prep.py <out folder>. Cut out of white with dev/art/ice/prep.py. Needs Pillow, numpy and cwebp."""
import sys, os, site, importlib.util
sys.path.append(site.getusersitepackages())
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; sys.argv = ['', '.', here, out, out]
spec = importlib.util.spec_from_file_location('ice', os.path.join(here, '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
import numpy as np
from PIL import Image, ImageOps
SHEETS = {'characters': ('npc_shelly', 'npc_moss', 'npc_pebble', 'npc_tock'), 'items': ('item_horn', 'item_seed', 'item_pipe', 'item_hand')}
SPLIT = {'characters': (640, 355), 'items': (690, 322)}
# These are the pictures of the sea book. In the water everybody and everything is a round body: see bodies.py.
READY = ('npc_shelly', 'npc_moss', 'npc_pebble', 'npc_tock')
for sheet, names in SHEETS.items():
    im = Image.open(f'{here}/{sheet}.png').convert('RGB'); X, Y = SPLIT[sheet]
    for i, n in enumerate(names):
        if n not in READY: continue
        c = im.crop((X if i % 2 else 0, Y if i > 1 else 0, 1280 if i % 2 else X, 720 if i > 1 else Y)); c = ImageOps.expand(c, 4, 'white'); rgb, a = ice.cut(c, True)
        yy, xx = np.where(a > .5); b = (max(xx.min()-4, 0), max(yy.min()-4, 0), min(xx.max()+4, c.width), min(yy.max()+1, c.height))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]
        img = ice.rgba(ice.bleed(rgb, a), a).resize((512, 512), Image.LANCZOS)
        ice.save(img, 'sight_'+n, 88); print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
