"""Chapter 3 photos in, game textures out: python3 -I prep.py <packages folder> <photos folder> <out folder> <models folder> <job>...
Same method as dev/art/forest/prep.py. Jobs: icebreaker frostjaw hailback flurry plants tiles views icons."""
import sys, os, subprocess
sys.path.append(sys.argv[1]); P, OUT, MOD = sys.argv[2:5]; JOBS = sys.argv[5:]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1024, 576; K = W/640
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
FISH = {
 'icebreaker': ([(135,163,203),(170,160,206),(200,159,208),(235,149,222),(270,135,241),(300,120,254),(340,107,268),(380,100,276),(420,99,279),(460,102,274),(500,110,265),(540,126,251),(570,138,238),(595,149,227),(612,161,217),(624,176,211),(632,187,206)], .5),
 'frostjaw': ([(112,168,199),(140,165,202),(170,158,212),(200,150,222),(240,138,238),(280,128,253),(320,118,264),(360,110,271),(400,104,276),(440,98,275),(480,96,270),(520,104,262),(560,116,252),(590,132,238),(612,154,222),(624,172,212),(631,186,203)], .66),
 'hailback': ([(70,165,193),(110,164,203),(150,160,219),(200,152,243),(250,141,266),(300,129,277),(350,116,281),(400,104,283),(450,96,276),(500,91,262),(540,89,246),(575,92,230),(600,101,218),(616,116,209),(625,134,201),(631,154,195)], .62),
 # The giant of chapter 1. Its photo and model lie in dev/art/reef.
 'reefback': ([(92,158,186),(120,152,188),(150,149,194),(180,143,205),(210,134,219),(240,125,233),(270,115,246),(300,107,256),(340,101,261),(380,98,263),(420,95,264),(460,91,263),(490,87,260),(520,85,260),(550,91,258),(580,106,247),(602,122,236),(617,139,224),(626,153,212),(632,166,199),(636,178,187)], .6),
 'flurry': ([(135,147,192),(160,143,194),(185,138,198),(205,122,225),(235,100,262),(265,80,285),(300,57,301),(340,42,314),(380,37,318),(420,41,313),(460,55,300),(500,77,277),(540,102,246),(570,124,226),(590,143,208),(603,158,197),(610,170,192)], .5),
}
# The snowflake fish in two more colours: how far to turn its hue, of 256.
FORMS = (('mint', 74), ('lilac', 164))
def save(img, name, q=86):
    t = f'{OUT}/{name}.png'; img.save(t); subprocess.run(['cwebp','-quiet','-exact','-q',str(q),'-alpha_q','90',t,'-o',f'{OUT}/{name}.webp'], check=True); os.remove(t)
def gauss(a, r):
    n = int(r*3); k = np.exp(-(np.arange(-n, n+1)**2)/(2*r*r)); k /= k.sum()
    f = lambda v: np.convolve(np.pad(v, n, mode='edge'), k, 'valid')
    return np.apply_along_axis(f, 0, np.apply_along_axis(f, 1, a.astype(np.float64)))
def bleed(rgb, a):  # carry edge colour outward, so no white halo appears at a distance
    acc, w = rgb*a[..., None], a.copy()
    for r in (2, 6, 18):
        b = gauss(a, r)[..., None]; c = np.stack([gauss(rgb[..., i]*a, r) for i in range(3)], -1)/np.maximum(b, 1e-4)
        m = (w < .5)[..., None] & (b > .02); acc = np.where(m, c, acc); w = np.where(m[..., 0], 1, w)
    return np.where((a > .5)[..., None], rgb, acc)
def normals(z, lum, detail):
    z = z + (lum - gauss(lum, 5))*detail
    n = np.stack([-np.gradient(z, axis=1), np.gradient(z, axis=0), np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def cut(im, flood):
    rgb = np.asarray(im, dtype=np.float64); solid = rgb.min(-1) < (246 if flood else 232)
    if flood:
        m = Image.fromarray(np.where(solid, 0, 255).astype(np.uint8)).copy()
        for xy in ((0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)):
            if m.getpixel(xy) == 255: ImageDraw.floodfill(m, xy, 128)
        solid = np.asarray(m) != 128
    e = Image.fromarray((solid*255).astype(np.uint8))
    if flood: e = e.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3))
    a = np.asarray(e.filter(ImageFilter.GaussianBlur(.8)), dtype=np.float64)/255
    return bleed(rgb, a), a
rgba = lambda rgb, a: Image.fromarray(np.dstack([np.clip(rgb,0,255), a*255]).astype(np.uint8))
def fish(job, first='flurry', forms=FORMS):
    yy0, xx0 = np.mgrid[:H, :W]
    im = Image.open(f'{P}/{job}.png').convert('RGB').resize((W, H), Image.LANCZOS); rgb, a = cut(im, True)
    if job == 'frostjaw':  # white paper showing between the teeth
        gap = (rgb.min(-1) > 225) & (xx0 > 540*K) & (yy0 > 185*K); rgb = np.where(gap[..., None], (8, 10, 16), rgb)
    st, fat = FISH[job]; s = np.array(st, float)*K; xs = np.arange(W); ys = np.arange(H)[:, None]
    top, bot = [gauss(np.interp(xs, s[:,0], s[:,i])[None], 14)[0] for i in (1, 2)]
    mid, half = (top+bot)/2, (bot-top)/2; inside = (xs >= s[0,0]) & (xs <= s[-1,0]+6)
    q = np.clip(1-((ys-mid)/half)**2, 0, 1); z = np.where(inside, half*fat*np.sqrt(q), 0)*np.clip((xs-s[0,0])/50, 0, 1)
    save(rgba(rgb, a), job); save(normals(gauss(z, 1.5), gauss(rgb.mean(-1), .7), .035), job+'_n', 90)
    if job == first:
        hsv = np.asarray(Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('HSV')).astype(int)
        for name, turn in forms:
            h = hsv.copy(); h[...,0] = (h[...,0] + turn) % 256
            save(rgba(np.asarray(Image.frombytes('HSV', (W, H), h.astype(np.uint8).tobytes()).convert('RGB'), dtype=float), a), name)
    U = W/4; rows = []  # body for Sculta: 2 units = 512 px, x forward, z up
    for x in np.linspace(s[0,0], s[-1,0], 22):
        m, h = np.interp(x, xs, mid), np.interp(x, xs, half)*.965
        rows.append(tuple(round(v, 4) for v in ((x-W/2)/U, h/U, h*fat/U, (H/2-m)/U)))
    t = ', '.join(f'({x}, ell({h},{w},{c}))' for x,h,w,c in rows)
    open(f'{MOD}/{job}.sculta','w').write(f'# {job}: body stations measured from the photo by prep.py (x forward, z up).\ndef ell(h, w, up) = [(-up - h*cos(2*pi*i/24), w*sin(2*pi*i/24)) for i in range(24)]\nbody = loft([{t}]) | rot(0,90,0) | smooth(80)\n')
def plants(names=('plume','lace','bell','star'), split=350, thin='lace', whole=False):
    im = Image.open(f'{P}/plants.png').convert('RGB')
    for i, n in enumerate(names):  # the lower row starts a little above the middle
        c = im.crop((i%2*640, i//2*split, i%2*640+640, 720 if i > 1 else split-1)); rgb, a = cut(c, whole)
        if whole and i < 3:  # light inside a plant is a little yellow, paper is not
            paper = np.asarray(c, dtype=float); a = np.where(gauss(((paper.min(-1) > 240) & (np.ptp(paper, -1) < 9)).astype(float), 1) > .45, 0, a); rgb = bleed(paper, a)
        yy, xx = np.where(a > .5); b = (max(xx.min()-4,0), max(yy.min()-4,0), min(xx.max()+4,640), min(yy.max()+1,c.height))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]; img = rgba(rgb, a).resize((512, 384), Image.LANCZOS)
        A = np.asarray(img, dtype=float); z = gauss(A[...,3]/255, 26)*(20 if n == thin else 60)
        save(img, n); save(normals(z, A[...,:3].mean(-1), .05), n+'_n', 88); print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
def tiles(names=('ice','frost')):
    for n in names:
        a = np.asarray(Image.open(f'{P}/{n}.png').convert('RGB').resize((720,720), Image.LANCZOS), dtype=float); m = 100
        for ax in (0, 1):
            a = np.moveaxis(a, ax, 0); t = np.linspace(0,1,m)[:,None,None]; a = np.moveaxis(np.concatenate([a[:m]*t + a[-m:]*(1-t), a[m:-m]]), 0, ax)
        save(Image.fromarray(a.astype(np.uint8)).resize((512,512), Image.LANCZOS), n, 84)
def views(names=('frozen','sky_aurora','sky_halo','sky_comet','sky_snowstorm')):
    for n in names: save(Image.open(f'{P}/{n}.png').convert('RGB'), n, 88)
def icons(sheet='icons3', names=('horn','slide','freeze','regrow','coat','drive')):
    im = Image.open(f'{P}/{sheet}.png').convert('RGB'); w, h = im.width/3, im.height/2
    for i, n in enumerate(names):
        c = np.asarray(im.crop((int(i%3*w), int(i//3*h), int(i%3*w+w), int(i//3*h+h))), dtype=float)
        a = np.clip((c.max(-1)-8)/110, 0, 1); yy, xx = np.where(a > .2); cx, cy = (xx.min()+xx.max())/2, (yy.min()+yy.max())/2
        r = max(np.ptp(xx), np.ptp(yy))/2+8; rgb = np.clip(c/np.maximum(a, .05)[..., None], 0, 255)
        save(rgba(rgb, a).crop((int(cx-r), int(cy-r), int(cx+r), int(cy+r))).resize((192,192), Image.LANCZOS), 'icon_'+n, 88)
if __name__ == '__main__':
    for j in JOBS: fish(j) if j in FISH else globals()[j]()
