"""Cuts the InkMath Year 3 pilot art into src/art/img/ + manifest.json, and makes contact.png.
  python3 dev/art/build_art.py      (from games/inkmath)
Sheets (dev/art/sheets/) made in ElevenLabs flow wufpvDq0vjzTJr5uvqQz (gpt-image-2.5-sunburst, covers/inkfish.png as style reference):
otto-a2/otto-b2 (Otto poses), res1 (Pearl, Mo, Ziggy, Bubbles), resb2 (Shelly, Sandy, homes), bg2, school1, school2, crane1, crane2, crane3 (crane-lamp + bottle), deco1, deco2.
Building pieces keep the sheet's native scale (1:1) so they stay consistent; Otto is cut 1:1 (~300 px tall)."""
import json
from pathlib import Path
from PIL import Image
import cutlib
from cutlib import split_items, to_rgba

OUT = cutlib.HERE.parent.parent / 'src' / 'art' / 'img'
cutlib.OUT = OUT
manifest = {}


def record(name, im, anchor=(0.5, 1.0)):
    p = cutlib.save(im, name)
    manifest[name] = {'file': p.name, 'w': im.width, 'h': im.height, 'anchor': list(anchor)}


def sheet(file, names, cols=2, rows=2, main_only=(), fit=None, scale=1.0):
    items = split_items(file, cols, rows, names, main_only=main_only)
    for n in names:
        im = Image.fromarray(to_rgba(*items[n]), 'RGBA')
        if fit:
            s = min(fit[0] / im.width, fit[1] / im.height)
        else:
            s = scale
        if s != 1.0:
            im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        record(n, im)


otto = ['otto-idle', 'otto-happy', 'otto-thinking', 'otto-point']
otto2 = ['otto-cheer', 'otto-write', 'otto-surprised', 'otto-proud']
sheet('otto-a2.png', otto, main_only=otto)
sheet('otto-b2.png', otto2, main_only=otto2)
sheet('res1.png', ['resident-pearl', 'resident-mo', 'resident-ziggy', 'resident-bubbles'], fit=(320, 240))
sheet('resb2.png', ['resident-shelly', 'resident-sandy', 'home-shell', 'home-coral'])
# residents: only the first two of resb2 are scaled down; homes stay native
for n in ('resident-shelly', 'resident-sandy'):
    im = Image.open(OUT / (n + '.png'))
    s = min(320 / im.width, 240 / im.height)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    else:
        s = min(1.0, s)
    record(n, im)
sheet('school1.png', ['bld-school-gate', 'bld-school-floor', 'bld-school-bell', 'bld-school-sign'])
sheet('school2.png', ['bld-desks', 'bld-lamp', 'bld-school', 'crane-rope'])
sheet('crane1.png', ['crane-base', 'crane-arm', 'crane-hook', 'crane-cab'])
sheet('crane2.png', ['crane'], cols=1, rows=1)
sheet('crane3.png', ['crane-lamp', 'bottle'], cols=2, rows=1)
sheet('deco1.png', ['deco-sea-glass-lantern', 'deco-anemone-garden', 'deco-shell-path', 'deco-kelp-arch'])
sheet('deco2.png', ['deco-treasure-chest', 'deco-bench', 'deco-pearl-fountain', 'deco-starfish-sign'])

bg = Image.open(cutlib.SHEETS / 'bg2.png').convert('RGB').resize((1920, 1080), Image.LANCZOS)
p = OUT / 'bg-coral-reef.png'
bg.save(p, optimize=True)
manifest['bg-coral-reef'] = {'file': p.name, 'w': 1920, 'h': 1080, 'anchor': [0.5, 0.5]}

(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')

# contact sheet
names = [n for n in manifest if n != 'bg-coral-reef']
cell, cols = 260, 6
rows = (len(names) + cols - 1) // cols
c = Image.new('RGB', (cols * cell, rows * cell + 330), (244, 237, 220))
for i, n in enumerate(names):
    im = Image.open(OUT / manifest[n]['file'])
    s = min((cell - 16) / im.width, (cell - 16) / im.height)
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    x, y = (i % cols) * cell + (cell - im.width) // 2, (i // cols) * cell + (cell - im.height) // 2
    c.paste(im, (x, y), im)
b = bg.resize((520, 292))
c.paste(b, (20, rows * cell + 20))
phone = bg.crop((960 - 250, 0, 960 + 250, 1080)).resize((135, 292))  # ~390x844 ratio centre crop
c.paste(phone, (580, rows * cell + 20))
c.save(cutlib.HERE / 'contact.png')
print(len(manifest), 'assets')
