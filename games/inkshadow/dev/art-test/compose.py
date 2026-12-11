"""Compose the 640x360 mock screen (x2 -> 1280x720). Run: python3 compose.py"""
import glob, math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W, H, T = 640, 360, 16
INK = (11, 11, 18, 255); RIM = (61, 123, 217, 255)
ts = Image.open('tileset_wang.png').convert('RGBA')
def crop(b): return ts.crop(b)
brick = crop((0, 48, 16, 64))                      # plain stone brick
cap = crop((12, 8, 28, 15))                         # cream worn-stone top edge
beam = crop((12, 33, 28, 38))                       # wooden beam bottom
def frames(path): return [Image.open(f).convert('RGBA') for f in sorted(glob.glob(path + '/frame_*.png'))]
def tint(im, mul):
    r, g, b, a = im.split()
    f = lambda c: c.point(lambda v: int(v * mul))
    return Image.merge('RGBA', (f(r), f(g), f(b), a))

scene = Image.new('RGBA', (W, H), (60, 46, 36, 255))
# back wall: dark brick
back = tint(brick, 0.78)
for y in range(0, H, T):
    for x in range(0, W, T):
        scene.alpha_composite(back, (x + (8 if (y // T) % 2 else 0) - 8, y))
# vignette-ish ceiling beams
for x in range(0, W, T):
    scene.alpha_composite(beam, (x, 0)); scene.alpha_composite(tint(beam, .8), (x, 5))
# floor at y=288 (18 tiles), 4 rows deep
FLOOR = 288
for x in range(0, W, T):
    scene.alpha_composite(cap, (x, FLOOR))
    for r in range(4):
        scene.alpha_composite(tint(brick, 1.15), (x, FLOOR + 7 + r * T))
# raised platform (left-middle) 7 tiles wide, 2 high at y=224
PX, PY = 64, 224
for i in range(7):
    scene.alpha_composite(cap, (PX + i * T, PY))
    scene.alpha_composite(beam, (PX + i * T, PY + 7)); scene.alpha_composite(tint(brick, .9), (PX + i * T, PY + 12))
# wall block on the right (3 wide, tall)
for ty in range(FLOOR - 112, FLOOR, T):
    for tx in range(W - 3 * T, W, T):
        scene.alpha_composite(brick, (tx, ty))
for tx in range(W - 3 * T, W, T): scene.alpha_composite(cap, (tx, FLOOR - 112 - 7))

# warm lantern light around Flint, then edge vignette
light = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ld = ImageDraw.Draw(light)
ld.ellipse((190, 130, 490, 340), fill=(255, 220, 140, 70)); light = light.filter(ImageFilter.GaussianBlur(25)); scene.alpha_composite(light)
vig = Image.new('RGBA', (W, H), (0, 0, 0, 0)); vd = ImageDraw.Draw(vig)
vd.rectangle((0, 0, W, H), fill=(20, 12, 8, 90)); vd.ellipse((-60, -50, W + 60, H + 40), fill=(0, 0, 0, 0)); vig = vig.filter(ImageFilter.GaussianBlur(40)); scene.alpha_composite(vig)
# sprites
idle = frames('flint/Idle/animations/cast/east')
flint = idle[4]
rat_idle = frames('rat/Idle/animations/idle/east')[0]
rat_atk = frames('rat/Idle/animations/attack/east')[2]

def bbox(im): return im.getchannel('A').getbbox()
def place(im, foot_x, foot_y, flip=False):
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    bb = bbox(im); scene.alpha_composite(im, (foot_x - (bb[0] + bb[2]) // 2, foot_y - bb[3]))
def shadowize(im):
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
    solid = Image.new('RGBA', im.size, INK); solid.putalpha(a)
    big = Image.new('L', (im.width + 2, im.height + 2), 0); big.paste(a, (1, 1))
    dil = big.filter(ImageFilter.MaxFilter(3))
    rim = Image.new('RGBA', big.size, RIM); rim.putalpha(dil)
    rim.alpha_composite(solid, (1, 1))
    # glowing eyes: near the head (upper third, right half since facing east)
    bb = a.getbbox(); ex = bb[0] + int((bb[2] - bb[0]) * .52); ey = bb[1] + int((bb[3] - bb[1]) * .17)
    px = rim.load()
    for dx in (0, 4):
        for dy in (0, 1):
            for ddx in (0, 1): px[ex + dx + ddx + 1, ey + dy + 1] = (215, 240, 255, 255)
    return rim
sh_rat = shadowize(rat_idle)
sh_rat.save('shadow_rat.png')

# shadow pool (where a foe was beaten), left floor
glow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glow)
PXc, PYc = 150, FLOOR + 2
gd.ellipse((PXc - 30, PYc - 8, PXc + 30, PYc + 8), fill=RIM[:3] + (150,))
glow = glow.filter(ImageFilter.GaussianBlur(5)); scene.alpha_composite(glow)
d = ImageDraw.Draw(scene)
d.ellipse((PXc - 20, PYc - 4, PXc + 20, PYc + 4), fill=INK, outline=RIM)
d.ellipse((PXc - 7, PYc - 2, PXc - 2, PYc), fill=(70, 70, 95, 255))
for dx in (-14, 12): d.rectangle((PXc + dx, PYc - 6, PXc + dx + 1, PYc - 4), fill=INK)
font = ImageFont.truetype('ark-pixel-12.otf', 12)
txt = 'Call 45%'; tw = d.textlength(txt, font=font)
d.rectangle((PXc - tw / 2 - 3, PYc - 30, PXc + tw / 2 + 3, PYc - 14), fill=(236, 224, 196, 235), outline=INK)
d.text((PXc - tw / 2, PYc - 29), txt, font=font, fill=INK)

# actors: Flint casts east toward rat blot; his bound shadow stands beside him
place(sh_rat, 296, FLOOR + 3)                    # bound shadow beside Flint (west of him)
place(flint, 340, FLOOR + 3)
place(rat_atk, 470, FLOOR + 3, flip=True)       # hostile blot (faces west, toward Flint)
# spell bolt between Flint and rat
bolt = Image.new('RGBA', (W, H), (0, 0, 0, 0)); bd = ImageDraw.Draw(bolt)
for i in range(5): bd.ellipse((392 + i * 12, 262 + (i % 2) * 2, 400 + i * 12, 270 + (i % 2) * 2), fill=(255, 214, 90, 220 - i * 25))
bolt = bolt.filter(ImageFilter.GaussianBlur(.6)); scene.alpha_composite(bolt)
# HUD
d = ImageDraw.Draw(scene)
d.rectangle((8, 8, 78, 14), fill=INK); d.rectangle((9, 9, 60, 13), fill=(190, 60, 50, 255))
d.rectangle((8, 17, 78, 23), fill=INK); d.rectangle((9, 18, 50, 22), fill=(70, 120, 215, 255))
scene.convert('RGB').save('screen_640.png')
scene.resize((W * 2, H * 2), Image.NEAREST).convert('RGB').save('screen.png')
