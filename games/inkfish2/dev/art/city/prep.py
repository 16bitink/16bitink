"""Chapter 4 photos in, game textures out: python3 -I prep.py <packages folder> <photos folder> <out folder> <models folder> <job>...
The method is the one of dev/art/ice/prep.py. Jobs: gildfin wardjaw warden amber plants tiles views icons door relics."""
import sys, os, importlib.util
spec = importlib.util.spec_from_file_location('ice', os.path.join(os.path.dirname(os.path.abspath(__file__)), '../ice/prep.py')); ice = importlib.util.module_from_spec(spec); spec.loader.exec_module(ice)
import numpy as np
from PIL import Image
# x, top, bottom of the BODY without fins, on a 640 x 360 grid, tail to nose; then thickness as a share of half height
ice.FISH.update({
 'gildfin': ([(170,147,192),(200,146,193),(230,142,198),(260,136,208),(300,124,226),(340,117,239),(380,114,245),(420,114,250),(460,118,251),(500,122,249),(540,130,240),(570,140,229),(595,154,218),(615,169,208),(628,180,201),(635,187,198)], .52),
 'wardjaw': ([(125,143,197),(150,145,198),(180,141,203),(210,128,216),(240,118,230),(280,106,247),(320,94,260),(360,84,267),(400,80,271),(440,85,271),(480,97,265),(510,104,259),(540,110,252),(570,115,246),(600,121,232),(614,127,223),(621,138,215),(626,158,203)], .64),
 # The ruins on its back are fins to the model: flat pictures that stand on the body.
 'warden': ([(95,148,208),(120,153,208),(150,153,209),(180,148,213),(210,142,218),(250,138,228),(300,125,238),(350,115,244),(400,113,247),(450,110,248),(490,112,247),(530,121,242),(570,131,235),(600,141,226),(620,149,217),(630,158,209),(634,175,200)], .66),
 'amber': ([(160,140,204),(190,139,204),(220,122,226),(250,96,256),(290,70,290),(330,50,312),(370,47,318),(410,51,313),(450,60,300),(490,78,284),(530,98,263),(570,120,238),(595,138,221),(612,153,205),(622,166,194),(627,175,188)], .5),
})
def door():  # a round stone on white: the picture is cut a little inside its edge
    im = Image.open(f'{ice.P}/door.png').convert('RGB'); a = np.asarray(im, dtype=float); yy, xx = np.where(a.min(-1) < 200)
    c = im.crop((int(np.percentile(xx,.05)), int(np.percentile(yy,.05)), int(np.percentile(xx,99.95)), int(np.percentile(yy,99.95)))).resize((512,512), Image.LANCZOS)
    rgb = np.asarray(c, dtype=float); y, x = np.mgrid[:512,:512]; al = np.clip((252-np.hypot(x-255.5, y-255.5))/2, 0, 1); lum = rgb.mean(-1)
    ice.save(ice.rgba(ice.bleed(rgb, al), al), 'door', 88); ice.save(ice.normals(ice.gauss(lum, 1.2)*.05, lum, .06), 'door_n', 88)
def relics():
    im = Image.open(f'{ice.P}/relics.png').convert('RGB')
    for i, n in enumerate(('crown','cup','sundisc','idol')):
        c = im.crop((i%2*640, i//2*355, i%2*640+640, 720 if i > 1 else 354)); rgb, a = ice.cut(c, False); yy, xx = np.where(a > .5); cx, cy = (xx.min()+xx.max())/2, (yy.min()+yy.max())/2; r = max(np.ptp(xx), np.ptp(yy))/2+4
        ice.save(ice.rgba(rgb, a).crop((int(cx-r), int(cy-r), int(cx+r), int(cy+r))).resize((256,256), Image.LANCZOS), n, 90)
JOBS = {
 'amber': lambda: ice.fish('amber', 'amber', (('jade', 92), ('azure', 142))),
 'plants': lambda: ice.plants(('tubes','goldfan','lamps','lotus'), 360, 'goldfan'),
 'tiles': lambda: ice.tiles(('masonry','mosaic')),
 'views': lambda: ice.views(('city','sky_ringed','sky_galaxy','sky_twinsuns','sky_meteors')),
 'icons': lambda: ice.icons('icons4', ('ram','echo','hush','mirror','gulp','surge')),
 'door': door, 'relics': relics,
}
for j in ice.JOBS: JOBS[j]() if j in JOBS else ice.fish(j)
