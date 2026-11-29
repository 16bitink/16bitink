"""Plots facing north, east and west (gate in that wall), the small mosque (Saffron Bay, November 29).

Sheets raw/gulf-faced-{home,shops,office}.png: 3 rows (gate north, east, west) x 4 columns (levels 1 to 4), each an
image edit of the kind's level 1-4 pictures. raw/gulf-mosque.png: one sprite. Run from this folder: python3 build_faced.py
"""
import numpy as np
from PIL import Image
import artlib as A

FACES = ("n", "e", "w")


def comps(path, rows):
    exp = sum(rows)
    for d in (5, 3, 1):
        cs = A.cut(path, dilate=d)
        if len(cs) == exp:
            return A.order(cs, rows)
    raise SystemExit(f"{path}: {len(cs)} components, expected {exp}")


for kind in ("home", "shops", "office"):
    cs = comps(f"raw/gulf-faced-{kind}.png", [4, 4, 4])
    for r, face in enumerate(FACES):
        for level in range(1, 5):
            print(A.save(cs[r * 4 + level - 1]["img"], f"b-gulf-{kind}-{face}{level}-0", width=160))

m = comps("raw/gulf-mosque.png", [1])
print(A.save(m[0]["img"], "b-gulf-mosque1-0", width=160))

# The port with its quay along the north edge, on the sea (the owner, November 29): raw/gulf-port-north.png, the works
# left and the open port right. 450 px wide (not the footprint's 480): the yard's depth then matches 3 cells at the
# game's tilt, so the quay line falls on the lot's north edge, the shoreline; the sea strip lies over the real sea.
# No painted water belongs to a lot (the owner, November 29): the sea strip above the quay is cut to transparent, so
# the map's own sea shows; the quay wall stays at the picture's top, the cranes reach out over the real sea.
def grow(m, n):
    """The mask grown by n pixels (4-neighbours)."""
    for _ in range(n):
        g = m.copy()
        g[1:, :] |= m[:-1, :]; g[:-1, :] |= m[1:, :]; g[:, 1:] |= m[:, :-1]; g[:, :-1] |= m[:, 1:]
        m = g
    return m


def no_sea(img, band=0.45):
    a = np.array(img.convert("RGBA")).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    sea = (g > 110) & (b > 120) & (r < 140) & (g > r + 35) & (b > r + 45)
    sea[int(a.shape[0] * band):, :] = False
    # Only the water joined to the picture's top or to the transparent background above the quay (a teal container
    # or a crane's paint is not the sea).
    seed = sea & (grow(a[..., 3] < 20, 2) | (np.arange(sea.shape[0])[:, None] == 0))
    while True:
        more = grow(seed, 1) & sea
        if (more == seed).all():
            break
        seed = more
    a[..., 3] = np.where(seed, 0, a[..., 3])
    # Water seen through a crane's frame above the quay line goes too (nothing but cranes stands over the sea).
    wide = (a[..., 3] > 20).mean(axis=1) > 0.8
    quay = int(np.argmax(wide)) if wide.any() else 0
    above = np.zeros_like(sea)
    above[:quay + 3, :] = True
    a[..., 3] = np.where(sea & above, 0, a[..., 3])
    out = Image.fromarray(a.astype("uint8"), "RGBA")
    return out.crop(out.getbbox())


p = comps("raw/gulf-port-north.png", [2])
print(A.save(no_sea(p[0]["img"]), "b-gulf-portworks1-0", width=450))
print(A.save(no_sea(p[1]["img"]), "b-gulf-port1-0", width=450))

# The contractors' camp with its gate in the north fence, facing the port's land gate across the first street.
cm = comps("raw/gulf-camp-north.png", [1])
print(A.save(cm[0]["img"], "b-gulf-camp1-0", width=320))
