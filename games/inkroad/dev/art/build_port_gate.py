"""Port land-gate parts (November 29): raw/gulf-port-gate.png, 2x2 sheet: gatehouse, barrier, island, holding decal.
Scale 80 px per game cell (2x of 40 plan px). Run from this folder: python3 build_port_gate.py"""
import numpy as np
from PIL import Image
import artlib as A

cs = A.cut("raw/gulf-port-gate.png", dilate=5)
assert len(cs) == 4, len(cs)
cs = A.order(cs, [2, 2])
gate, barrier, island, hold = (c["img"] for c in cs)
print(A.save(gate, "part-port-gatehouse", width=320))   # 4 cells wide
print(A.save(barrier, "part-port-barrier", width=96))
print(A.save(island, "part-port-island", width=240))
# Decal: keep the feathered alpha (no fringe clean), trim to faint alpha, then fade the outermost rim to 0.
im = hold.convert("RGBA")
a = np.array(im)
bb = Image.fromarray(a[..., 3]).point(lambda v: 255 if v > 3 else 0).getbbox()
im = im.crop(bb).resize((320, round((bb[3] - bb[1]) * 320 / (bb[2] - bb[0]))), Image.LANCZOS)
a = np.array(im).astype(float)
h, w = a.shape[:2]
yy, xx = np.mgrid[0:h, 0:w]
edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / 6.0
a[..., 3] *= np.clip(edge, 0, 1)
im = Image.fromarray(a.astype("uint8"), "RGBA")
im.save(A.OUT / "part-port-holding.webp", "WEBP", quality=88, method=6)
print(im.size)
