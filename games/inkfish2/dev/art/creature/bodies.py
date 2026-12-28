"""Skins for the round bodies of the characters: python3 -I bodies.py <out folder> [<name>...]. Names run side by side when started one by one. The photo is taken apart into layers, one below the other, so that nothing is painted on what lies behind it. Shapes: src/sea/figures/shapes.ts. Needs Pillow, numpy and cwebp."""
import sys, os, site, importlib.util
sys.path.append(site.getusersitepackages())
here = os.path.dirname(os.path.abspath(__file__)); out = sys.argv[1]; WANT = sys.argv[2:]; sys.argv = ['', '.', here, out, out]
spec = importlib.util.spec_from_file_location('ice', os.path.join(here, '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
import numpy as np
from PIL import Image, ImageDraw
SHELL = [(44,90),(100,34),(200,12),(290,36),(345,84),(376,124),(420,152),(385,176),(355,206),(320,237),(270,268),(225,286),(180,290),(105,272),(56,226),(44,160)]
FORE = [(1062,166),(1080,190),(1076,232),(1000,328),(885,340),(885,290),(936,218),(990,172)]
HIND = [(680,215),(806,224),(812,250),(700,292),(680,280)]
CAPS = [[(788,76),(824,76),(824,118),(788,118)],[(764,108),(796,108),(796,150),(752,150),(752,124),(764,124)],[(850,136),(882,136),(882,170),(850,170)],[(924,96),(964,96),(964,142),(924,142)],[(950,58),(986,58),(986,92),(950,92)],[(882,28),(914,28),(914,64),(882,64)],[(834,66),(854,66),(854,94),(834,94)]]
CLAW = [(838,505),(870,500),(935,540),(1000,560),(1075,630),(1072,672),(1000,682),(900,668),(850,620),(846,560)]
STALKS = [(1012,470),(1012,384),(1055,384),(1052,470)]
FACE = [(880,490),(985,480),(1030,462),(1096,470),(1090,520),(1060,560),(1010,560),(940,538),(880,505)]
# Each layer: what belongs to it, what is taken out of it.
FIGURES = {
 'npc_shelly': ('characters', (20,0,620,350), [([SHELL], []), ([[(20,0),(640,0),(640,350),(20,350)]], [SHELL])]),
 'npc_moss': ('characters', (670,20,590,325), [([[(690,195),(750,120),(780,70),(890,22),(985,28),(1045,60),(1098,100),(1070,128),(1040,160),(985,186),(940,206),(890,228),(800,224),(705,210)]], [FORE]), ([[(1060,130),(1100,78),(1255,78),(1255,205),(1098,212),(1080,240),(1072,180)],[(815,232),(932,222),(920,256),(840,262)]], [FORE]), ([FORE, HIND, *CAPS], [])]),
 'npc_pebble': ('characters', (10,365,610,335), [([[(125,365),(620,365),(620,600),(500,606),(500,652),(125,640)]], [[(372,590),(394,620),(386,664),(230,700),(195,680),(210,636),(290,612)]]), ([[(368,598),(392,620),(384,662),(240,692),(200,676),(212,640),(290,616)],[(10,550),(122,552),(140,634),(10,640)]], [])]),
 'npc_tock': ('characters', (700,375,550,320), [([[(755,480),(800,430),(900,395),(1012,398),(1012,455),(1100,470),(1152,480),(1100,492),(1030,468),(985,478),(880,496),(800,496)]], [STALKS]), ([CLAW], []), ([[(700,500),(770,498),(836,505),(842,620),(850,690),(700,690)]], [CLAW]), ([FACE, STALKS], [CLAW])]),
}
FIGURES.update({f'item_{n}': ('items', b, [([[(b[0],b[1]),(b[0]+b[2],b[1]),(b[0]+b[2],b[1]+b[3]),(b[0],b[1]+b[3])]], [])]) for n, b in (('horn',(80,0,560,330)),('seed',(790,5,270,350)),('pipe',(290,320,110,385)),('hand',(735,355,470,305)))})
# The outermost pixels of the photo are its rim light.
EDGE = 5
def nearest(on):
    """For every pixel, the nearest one that is on, and how far that is."""
    yy, xx = np.indices(on.shape); h, w = on.shape; ny = np.where(on, yy, 10**5); nx = np.where(on, xx, 10**5); k = 512
    while k:
        for dy in (-k, 0, k):
            for dx in (-k, 0, k):
                y, x = np.clip(yy+dy, 0, h-1), np.clip(xx+dx, 0, w-1); cy, cx = ny[y, x], nx[y, x]
                m = (cy-yy)**2.0 + (cx-xx)**2.0 < (ny-yy)**2.0 + (nx-xx)**2.0; ny, nx = np.where(m, cy, ny), np.where(m, cx, nx)
        k //= 2
    return np.hypot(ny-yy, nx-xx), ny, nx
# Whose skin goes on past the edge, and how far to the right on the photo: further on is the face, and it would get a second one.
FURRY = {'npc_pebble': 400}
def fill(rgb, a, furry=0):
    """Carries what is there far into what is not."""
    acc, w = rgb*a[..., None], a.copy()
    for r in (2, 6, 18, 50, 120):
        b = ice.gauss(a, r); c = np.stack([ice.gauss(rgb[..., i]*a, r) for i in range(3)], -1)/np.maximum(b, 1e-5)[..., None]
        m = (w < .5) & (b > (.02 if r < 120 else 1e-5)); acc = np.where(m[..., None], c, acc); w = np.where(m, 1, w)
    acc = np.where((a > .5)[..., None], rgb, acc)
    if not furry: return acc
    # While it turns you see a little past the edge of the photo. There the skin goes on, turned over at the edge, or a smooth pale rim shows.
    far, ny, nx = nearest(a > .5); yy, xx = np.indices(a.shape); h, w = a.shape
    d = np.maximum(far, 1); ry = np.clip(np.round(ny + (ny-yy)*(1 + EDGE/d)), 0, h-1).astype(int); rx = np.clip(np.round(nx + (nx-xx)*(1 + EDGE/d)), 0, w-1).astype(int)
    k = ((a < .5) & (a[ry, rx] > .5))*np.clip((90-far)/45, 0, 1)*np.clip((furry-nx)/30, 0, 1); return acc + (rgb[ry, rx]-acc)*k[..., None]
for name, (sheet, (x, y, w, h), layers) in FIGURES.items():
    if WANT and name not in WANT: continue
    im = Image.open(f'{here}/{sheet}.png').convert('RGB'); _, alpha = ice.cut(im, True); rgb = np.asarray(im, dtype=float)
    # Off the edge, where white paper shines through.
    e = Image.fromarray((np.clip(ice.gauss(alpha, 1.2)*2.4-1.4, 0, 1)*255).astype(np.uint8)); alpha = np.asarray(e, dtype=float)/255
    skins, grain = [], []
    for take, leave in layers:
        m = Image.new('L', im.size, 0); d = ImageDraw.Draw(m)
        for q in take: d.polygon(q, fill=255)
        for q in leave: d.polygon(q, fill=0)
        a = (alpha*(np.asarray(m, dtype=float)/255))[y:y+h, x:x+w]; s = fill(rgb[y:y+h, x:x+w], (a > .5).astype(float), FURRY.get(name, 0))
        skins.append(s); grain.append(np.asarray(ice.normals(np.zeros((h, w)), ice.gauss(s.mean(-1), .7), .03), dtype=np.uint8))
    ice.save(Image.fromarray(np.clip(np.vstack(skins), 0, 255).astype(np.uint8)), f'fig_{name}', 88); ice.save(Image.fromarray(np.vstack(grain)), f'fig_{name}_n', 84); print(name, len(layers))
# The small pictures beside your goal: what you carry.
for name, box in (('horn', (80,0,645,330)), ('seed', (790,5,1060,355)), ('pipe', (290,320,400,705)), ('hand', (735,355,1205,660))):
    if WANT and f'icon_{name}' not in WANT: continue
    rgb, a = ice.cut(Image.open(f'{here}/items.png').convert('RGB').crop(box), True); img = ice.rgba(ice.bleed(rgb, a), a)
    if name == 'pipe': img = img.rotate(-40, Image.BICUBIC, True)
    k = 118/max(img.size); img = img.resize((round(img.width*k), round(img.height*k)), Image.LANCZOS)
    sq = Image.new('RGBA', (128, 128)); sq.paste(img, ((128-img.width)//2, (128-img.height)//2)); ice.save(sq, f'fig_icon_{name}', 88)
