"""Chapter 5 photos in, game textures out: python3 -I prep.py <packages folder> <photos folder> <out folder> <models folder> <job>...
The method is the one of dev/art/ice/prep.py. Jobs: emberjaw blush plants tiles views things eye source."""
import sys, os, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('ice', os.path.join(here, '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
ice.FISH.update({
 'emberjaw': ([(118,158,200),(140,155,194),(165,156,193),(190,150,199),(220,139,210),(250,125,228),(280,113,241),(310,103,252),(340,94,257),(370,90,260),(400,89,262),(440,94,262),(480,102,259),(520,109,250),(550,120,241),(580,135,229),(600,147,220),(615,159,212),(624,168,205),(630,184,195)], .66),
 'blush': ([(142,154,200),(165,153,200),(190,151,203),(215,146,211),(240,133,226),(270,113,243),(300,96,256),(330,85,267),(360,79,276),(400,78,281),(440,82,279),(480,93,269),(520,111,252),(555,130,235),(580,150,217),(595,164,206),(604,176,198),(608,184,194)], .52),
})
def tiles():
    im = Image.open(f'{ice.P}/tiles.png').convert('RGB')
    for n, x in (('quartz', 0), ('polyps', 640)):
        # The rose stone and the pale carpet, each on its own half.
        c = im.crop((x+6, 40, x+634, 668)).resize((720, 720), Image.LANCZOS); c.save(f'{ice.OUT}/{n}.png')
    photos, ice.P = ice.P, ice.OUT; ice.tiles(('quartz', 'polyps')); ice.P = photos
def opening(a, x, y):  # the white inside the ring only
    m = Image.fromarray(np.where(np.asarray(a) > 244, 255, 0).astype(np.uint8)).copy(); ImageDraw.floodfill(m, (x, y), 128)
    hole = Image.fromarray(np.where(np.asarray(m) == 128, 255, 0).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(.8))
    return 1-np.asarray(hole, dtype=float)/255
CELLS = {'harp': (440,0,850,356), 'cascade': (850,0,1280,358), 'gate_heart': (0,358,440,720), 'rune_heart': (440,358,850,720)}
def things():
    im = Image.open(f'{ice.P}/things.png').convert('RGB')
    for n, box in CELLS.items():
        c = ImageOps.expand(im.crop(box), 4, 'white'); rgb, a = ice.cut(c, True)
        if n == 'harp':
            strings = Image.new('L', c.size, 0); W, H = c.size; bx = np.where(a > .5); x0, x1, y0, y1 = bx[1].min(), bx[1].max(), bx[0].min(), bx[0].max()
            ImageDraw.Draw(strings).polygon([(x0+u*(x1-x0), y0+v*(y1-y0)) for u, v in ((.15,.22),(.3,.25),(.52,.2),(.79,.08),(.7,.74),(.56,.6),(.2,.33))], fill=255)
            a = np.where((np.asarray(strings) > 0) & (rgb.min(-1) > 238), 0, a)
        if n == 'gate_heart': a = np.minimum(a, opening(np.asarray(c).min(-1), 224, 180))
        yy, xx = np.where(a > .5); b = (max(xx.min()-4, 0), max(yy.min()-4, 0), min(xx.max()+4, c.width), min(yy.max()+1, c.height))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]
        img = ice.rgba(ice.bleed(rgb, a), a).resize((512, 512), Image.LANCZOS)
        A = np.asarray(img, dtype=float); z = ice.gauss(A[..., 3]/255, 26)*50
        ice.save(img, 'sight_'+n, 88); ice.save(ice.normals(z, A[..., :3].mean(-1), .05), f'sight_{n}_n', 84); print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
def eye():  # for the very end: the open eye, soft at its rim, and the one it belongs to
    im = Image.open(f'{ice.P}/things.png').convert('RGB').crop((852, 380, 1280, 714)); rgb, a = ice.cut(im, True)
    yy, xx = np.where(a > .5); b = (xx.min(), yy.min(), xx.max(), yy.max()); rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]
    h, w = a.shape; y, x = np.mgrid[:h, :w]; d = np.hypot((x-w/2)/(w/2), (y-h/2)/(h/2)); soft = np.clip((1.0-d)/.3, 0, 1)
    ice.save(ice.rgba(rgb, a*soft*soft*(3-2*soft)), 'fig_eye', 88); print('eye', w, h)
    ice.save(Image.open(os.path.join(here, '../creature/creature.png')).convert('RGB'), 'fig_creature', 84)
def source():  # the Heart itself: its petals keep their own outline
    c = ImageOps.expand(Image.open(f'{ice.P}/things.png').convert('RGB').crop((40, 8, 410, 356)), 4, 'white'); rgb, a = ice.cut(c, True)
    # Off the edge, where white paper shines through.
    a = np.clip(ice.gauss(a, 1.1)*2.4-1.4, 0, 1); yy, xx = np.where(a > .5); b = (xx.min()-3, yy.min()-3, xx.max()+4, yy.max()+4)
    rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (ice.bleed(rgb, a), a)]; h, w = a.shape
    big = lambda im: im.resize((w*2, h*2), Image.LANCZOS)
    img = big(ice.rgba(rgb, a)); A = np.asarray(img, dtype=float)
    ice.save(img, 'fig_heart', 90); ice.save(ice.normals(ice.gauss(A[..., 3]/255, 40)*60, A[..., :3].mean(-1), .06), 'fig_heart_n', 86); print('heart', round(w/h, 3))
JOBS = {
 'blush': lambda: ice.fish('blush', 'blush', (('honey', 13), ('plum', 200))),
 'plants': lambda: ice.plants(('bulbs','rosefan','curls','pearlcup'), 360, 'rosefan', True),
 'tiles': tiles, 'views': lambda: ice.views(('warmhall',)), 'things': things, 'source': source, 'eye': eye,
}
for j in ice.JOBS: JOBS[j]() if j in JOBS else ice.fish(j)
