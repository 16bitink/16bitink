"""The snap flower of hunt 7, open and shut, from one photo: python3 prep.py <photos folder> <out folder>
Cuts both out at the same scale and on the same foot, with the method of dev/art/forest/prep.py."""
import sys, os, types
HERE = os.path.dirname(os.path.abspath(__file__)); P, OUT = sys.argv[1:3]
import numpy as np
from PIL import Image
forest = types.ModuleType('forest'); argv, sys.argv = sys.argv, ['', '.', P, OUT, OUT]
exec(open(f'{HERE}/../forest/prep.py').read(), forest.__dict__); sys.argv = argv
im = Image.open(f'{P}/snapflower.png').convert('RGB'); S = 720
for name, mid in (('snapopen', 378), ('snapshut', 1077)):
    c = Image.new('RGB', (S, S), 'white'); x = mid - S//2
    c.paste(im.crop((max(x, 0), 0, min(x+S, im.width), S)), (max(-x, 0), 0))
    if name == 'snapshut': c.paste('white', (0, 0, 90, S))
    rgb, a = forest.cut(c, True)
    # White that the teeth close in is not part of the plant either.
    a = a*np.clip((250-np.asarray(c, dtype=float).min(-1))/5, 0, 1)
    img = forest.rgba(rgb, a).resize((512, 512), Image.LANCZOS); A = np.asarray(img, dtype=float)
    forest.save(img, name); forest.save(forest.normals(forest.gauss(A[..., 3]/255, 24)*55, A[..., :3].mean(-1), .05), name+'_n', 88)
