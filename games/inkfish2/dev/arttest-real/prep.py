"""Photos in, game textures out: cut-outs, baked object-space normals, body stations for Sculta, tileables, caustics."""
import sys, json, subprocess, os
sys.path.append(sys.argv[1]); P, OUT, MOD, job = sys.argv[2:6]
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
W, H = 1024, 576; K = W / 640
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
FISH = {
 'player': ([(150,146,208),(200,141,217),(250,113,242),(300,93,262),(350,83,276),(400,79,280),(450,82,276),(500,95,264),(550,117,247),(590,140,226),(615,163,211),(627,182,199)], .46),
 'hunter': ([(130,149,206),(190,134,223),(250,100,258),(300,85,269),(350,79,275),(400,78,276),(450,83,272),(500,98,268),(550,120,261),(580,139,248),(610,160,231),(628,180,212)], .56),
 'clown': ([(120,132,224),(165,136,224),(210,120,236),(260,92,257),(300,79,267),(350,75,270),(400,74,272),(450,77,270),(500,90,262),(550,113,246),(590,139,229),(615,164,212),(626,180,199)], .5),
}
def save(img, name, q=86):
    t = f'{OUT}/{name}.png'; img.save(t); subprocess.run(['cwebp','-quiet','-q',str(q),'-alpha_q','90',t,'-o',f'{OUT}/{name}.webp'], check=True); os.remove(t)
blur = lambda a, r: np.asarray(Image.fromarray(a.astype(np.float32), 'F').filter(ImageFilter.GaussianBlur(r)) if False else gauss(a, r))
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
    d = lum - gauss(lum, 5); z = z + d*detail
    gx = np.gradient(z, axis=1); gy = -np.gradient(z, axis=0)
    n = np.stack([-gx, -gy, np.ones_like(z)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    return Image.fromarray(((n*.5+.5)*255).astype(np.uint8))
def cut(im, flood):
    rgb = np.asarray(im, dtype=np.float64); solid = rgb.min(-1) < (246 if flood else 232)
    if flood:
        m = Image.fromarray(np.where(solid, 0, 255).astype(np.uint8)); m = m.copy()
        for xy in ((0,0),(im.width-1,0),(0,im.height-1),(im.width-1,im.height-1)):
            if m.getpixel(xy) == 255: ImageDraw.floodfill(m, xy, 128)
        solid = np.asarray(m) != 128
    e = Image.fromarray((solid*255).astype(np.uint8))
    if flood: e = e.filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(3))
    a = np.asarray(e.filter(ImageFilter.GaussianBlur(.8)), dtype=np.float64)/255
    return bleed(rgb, a), a
rgba = lambda rgb, a: Image.fromarray(np.dstack([np.clip(rgb,0,255), a*255]).astype(np.uint8), 'RGBA')
if job in FISH:
    im = Image.open(f'{P}/{job}.png').convert('RGB').resize((W, H), Image.LANCZOS); rgb, a = cut(im, True)
    st, fat = FISH[job]; s = np.array(st, float)*K; xs = np.arange(W); ys = np.arange(H)[:, None]
    top, bot = np.interp(xs, s[:,0], s[:,1]), np.interp(xs, s[:,0], s[:,2])
    top, bot = gauss(top[None], 14)[0], gauss(bot[None], 14)[0]
    mid, half = (top+bot)/2, (bot-top)/2; inside = (xs >= s[0,0]) & (xs <= s[-1,0]+6)
    q = np.clip(1-((ys-mid)/half)**2, 0, 1); z = np.where(inside, half*fat*np.sqrt(q), 0)*np.clip((xs-s[0,0])/50, 0, 1)
    lum = rgb.mean(-1); save(rgba(rgb, a), job); save(normals(gauss(z, 1.5), gauss(lum, .7), .035), job+'_n', 90)
    if job == 'player':  # two more reef species from the same photo
        l = (rgb @ [.3,.45,.25])/255
        for name, lo, hi in (('chromis',(0,60,70),(150,255,205)), ('lemon',(120,50,0),(255,235,60)), ('anthias',(110,0,50),(255,150,165))):
            t = np.clip((l*1.75)[..., None], 0, 1); yy, xx = np.mgrid[0:H,0:W]; e = np.clip((30-np.hypot(xx-575*K, yy-169*K))/3, 0, 1)[..., None]
            save(rgba((np.array(lo)*(1-t)+np.array(hi)*t)*(1-e)+rgb*e, a), name)
    # Body for Sculta: 2 units = 512 px, x forward, z up.
    U = W/4; rows = []
    for x in np.linspace(s[0,0], s[-1,0], 22):
        m, h = np.interp(x, xs, mid), np.interp(x, xs, half)*.965
        rows.append((round((x-W/2)/U,4), round(h/U,4), round(h*fat/U,4), round((H/2-m)/U,4)))
    st = ', '.join(f'({x}, ell({h},{w},{c}))' for x,h,w,c in rows)
    open(f'{MOD}/{job}.sculta','w').write(f'# {job}: body stations measured from the photo by prep.py (x forward, z up).\ndef ell(h, w, up) = [(-up - h*cos(2*pi*i/24), w*sin(2*pi*i/24)) for i in range(24)]\nbody = loft([{st}]) | rot(0,90,0) | smooth(80)\n')
elif job == 'corals':
    im = Image.open(f'{P}/corals.png').convert('RGB')
    for i, n in enumerate(('staghorn','fan','sponge','brain')):
        c = im.crop((i%2*640, i//2*360, i%2*640+640, i//2*360+360)); rgb, a = cut(c, False)
        yy, xx = np.where(a > .5); b = (max(xx.min()-4,0), max(yy.min()-4,0), min(xx.max()+4,640), min(yy.max()+1,360))
        rgb, a = [v[b[1]:b[3], b[0]:b[2]] for v in (rgb, a)]; img = rgba(rgb, a).resize((512, 384), Image.LANCZOS)
        A = np.asarray(img, dtype=float); z = gauss(A[...,3]/255, 26)*(8 if n == 'fan' else 60)
        save(img, n); save(normals(z, A[...,:3].mean(-1), .05), n+'_n', 88)
        print(n, round((b[2]-b[0])/(b[3]-b[1]), 3))
else:
    if job == 'tiles':
        for n in ('rock','sand'):
            a = np.asarray(Image.open(f'{P}/{n}.png').convert('RGB').crop((280,0,1000,720)), dtype=float); m = 120
            for ax in (0, 1):
                a = np.moveaxis(a, ax, 0); t = np.linspace(0,1,m)[:,None,None]; h = a[:m]*t + a[-m:]*(1-t); a = np.moveaxis(np.concatenate([h, a[m:-m]]), 0, ax)
            save(Image.fromarray(a.astype(np.uint8)).resize((512,512), Image.LANCZOS), n, 84)
        im = Image.open(f'{P}/reef.png').convert('RGB'); save(im, 'reef', 90)
    rng = np.random.default_rng(4); N = 256; p = rng.random((34,2)); g = np.stack(np.meshgrid(np.arange(N)/N, np.arange(N)/N), -1)
    d = np.abs(g[:,:,None]-p); d = np.minimum(d, 1-d); d = np.sort(np.sqrt((d**2).sum(-1)), -1)
    c = np.exp(-(d[...,1]-d[...,0])*34)*.85 + np.exp(-(d[...,1]-d[...,0])*8)*.25
    save(Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)), 'caustic', 85)
