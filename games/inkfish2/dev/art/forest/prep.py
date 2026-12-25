"""Chapter 2 photos in, game textures out: python3 -I prep.py <packages folder> <photos folder> <out folder> <models folder> <job>...
Same method as dev/arttest-alien/prep.py. Jobs: skipper barkjaw eel leaflet plants tiles views icons."""
import sys, os, subprocess
sys.path.append(sys.argv[1]); P, OUT, MOD = sys.argv[2:5]; JOBS = sys.argv[5:]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1024, 576; K = W/640
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
FISH = {
 'skipper': ([(140,159,195),(170,163,192),(200,158,198),(230,148,214),(260,138,228),(300,128,241),(350,122,247),(400,120,249),(450,124,247),(500,134,242),(540,145,235),(575,157,226),(600,169,216),(620,180,208),(633,189,200)], .5),
 'barkjaw': ([(105,151,191),(150,150,193),(200,144,204),(250,140,214),(300,141,219),(350,143,223),(400,146,226),(450,150,225),(480,154,220),(510,161,214),(540,168,210),(570,172.5,207),(600,174,205),(622,174,205),(633,179,201)], .72),
 'eel': ([(10,174,179),(60,165,189),(100,157,192),(150,156,196),(200,156,201),(250,155,206),(300,154,208),(350,153,211),(400,151,214),(440,146,215),(470,141,217),(505,140,219),(540,144,217),(570,152,211),(600,163,206),(618,171,201),(633,182,192)], .85),
 'leaflet': ([(130,166,189),(160,160,196),(200,143,212),(250,112,240),(300,80,274),(340,56,300),(380,43,302),(420,47,292),(460,63,276),(500,86,256),(540,112,235),(580,139,213),(605,156,200),(624,169,188)], .26),
}
# The leaf fish in two more colours: how far to turn its hue, of 256.
FORMS = (('iris', -44), ('aqua', -112))
def save(img, name, q=86):
    t = f'{OUT}/{name}.png'; img.save(t); subprocess.run(['cwebp','-quiet','-q',str(q),'-alpha_q','90',t,'-o',f'{OUT}/{name}.webp'], check=True); os.remove(t)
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
def fish(job):
    im = Image.open(f'{P}/{job}.png').convert('RGB').resize((W, H), Image.LANCZOS); rgb, a = cut(im, True)
    st, fat = FISH[job]; s = np.array(st, float)*K; xs = np.arange(W); ys = np.arange(H)[:, None]
    top, bot = [gauss(np.interp(xs, s[:,0], s[:,i])[None], 14)[0] for i in (1, 2)]
    mid, half = (top+bot)/2, (bot-top)/2; inside = (xs >= s[0,0]) & (xs <= s[-1,0]+6)
    q = np.clip(1-((ys-mid)/half)**2, 0, 1); z = np.where(inside, half*fat*np.sqrt(q), 0)*np.clip((xs-s[0,0])/50, 0, 1)
    save(rgba(rgb, a), job); save(normals(gauss(z, 1.5), gauss(rgb.mean(-1), .7), .035), job+'_n', 90)
    if job == 'leaflet':
        hsv = np.asarray(Image.fromarray(np.clip(rgb,0,255).astype(np.uint8)).convert('HSV')).astype(int)
        for name, turn in FORMS:
            h = hsv.copy(); h[...,0] = (h[...,0] + turn) % 256
            save(rgba(np.asarray(Image.frombytes('HSV', (W, H), h.astype(np.uint8).tobytes()).convert('RGB'), dtype=float), a), name)
    U = W/4; rows = []  # body for Sculta: 2 units = 512 px, x forward, z up
    for x in np.linspace(s[0,0], s[-1,0], 22):
        m, h = np.interp(x, xs, mid), np.interp(x, xs, half)*.965
        rows.append(tuple(round(v, 4) for v in ((x-W/2)/U, h/U, h*fat/U, (H/2-m)/U)))
    t = ', '.join(f'({x}, ell({h},{w},{c}))' for x,h,w,c in rows)
    open(f'{MOD}/{job}.sculta','w').write(f'# {job}: body stations measured from the photo by prep.py (x forward, z up).\ndef ell(h, w, up) = [(-up - h*cos(2*pi*i/24), w*sin(2*pi*i/24)) for i in range(24)]\nbody = loft([{t}]) | rot(0,90,0) | smooth(80)\n')
def plants():
    im = Image.open(f'{P}/plants.png').convert('RGB')
    for i, n in enumerate(('fern','kelp','pitcher','lily')):  # the lower row starts a little above the middle
        c = im.crop((i%2*640, i//2*350, i%2*640+640, 720 if i > 1 else 349)); rgb, a = cut(c, False)
        yy, xx = np.where(a > .5); b = (max(xx.min()-4,0), max(yy.min()-4,0), min(xx.max()+4,640), min(yy.max()+1,c.height))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]; img = rgba(rgb, a).resize((512, 384), Image.LANCZOS)
        A = np.asarray(img, dtype=float); z = gauss(A[...,3]/255, 26)*(20 if n == 'kelp' else 60)
        save(img, n); save(normals(z, A[...,:3].mean(-1), .05), n+'_n', 88); print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
def tiles():
    for n in ('bark','moss'):
        a = np.asarray(Image.open(f'{P}/{n}.png').convert('RGB').resize((720,720), Image.LANCZOS), dtype=float); m = 100
        for ax in (0, 1):
            a = np.moveaxis(a, ax, 0); t = np.linspace(0,1,m)[:,None,None]; a = np.moveaxis(np.concatenate([a[:m]*t + a[-m:]*(1-t), a[m:-m]]), 0, ax)
        save(Image.fromarray(a.astype(np.uint8)).resize((512,512), Image.LANCZOS), n, 84)
def views():
    for n in ('forest','sky_canopy','sky_fireflies','sky_rain','sky_moon'): save(Image.open(f'{P}/{n}.png').convert('RGB'), n, 88)
def icons():
    im = Image.open(f'{P}/icons2.png').convert('RGB'); w, h = im.width/3, im.height/2
    for i, n in enumerate(('leap','skip','dive','bubble','cloak','ray')):
        c = np.asarray(im.crop((int(i%3*w), int(i//3*h), int(i%3*w+w), int(i//3*h+h))), dtype=float)
        if n == 'cloak': c = np.sort(c, -1) * (.75, .98, 1)  # all icons share one cyan
        a = np.clip((c.max(-1)-8)/110, 0, 1); yy, xx = np.where(a > .2); cx, cy = (xx.min()+xx.max())/2, (yy.min()+yy.max())/2
        r = max(np.ptp(xx), np.ptp(yy))/2+8; rgb = np.clip(c/np.maximum(a, .05)[..., None], 0, 255)
        save(rgba(rgb, a).crop((int(cx-r), int(cy-r), int(cx+r), int(cy+r))).resize((192,192), Image.LANCZOS), 'icon_'+n, 88)
for j in JOBS: fish(j) if j in FISH else globals()[j]()
