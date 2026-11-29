"""Desert-start pieces: port works, contractors' camp, tea van, fuel station 2, ground pieces, peg."""
import numpy as np
from PIL import Image
import artlib as A


def comps(path, rows):
    exp = sum(rows)
    for d in (5, 3, 1):
        cs = A.cut(path, dilate=d)
        if len(cs) == exp:
            return A.order(cs, rows)
    raise SystemExit(f"{path}: {len(cs)} components, expected {exp}")


def put(img, name, size):
    """Place img (resized to fit width, keep aspect) centred in an exact canvas, save webp."""
    im = A.clean(img)
    k = min(size[0] / im.width, size[1] / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    out = Image.new("RGBA", size, (0, 0, 0, 0))
    out.alpha_composite(im, ((size[0] - im.width) // 2, (size[1] - im.height) // 2))
    out.save(A.OUT / f"{name}.webp", "WEBP", quality=88, method=6)
    return out.size


# ---- works + camp
w = comps("raw/gulf-desert-works.png", [2])
# The port works picture is build_faced.py's now (quay on the north edge, November 29).
# The camp picture is build_faced.py's now (its gate in the north fence, facing the port's, November 29).

# ---- tea van + fuel 2
f = comps("raw/gulf-desert-fuel.png", [2])
print(A.save(f[0]["img"], "prop-karak-van", fit=(100, 72)))
print(A.save(f[1]["img"], "b-gulf-fuel2-0", width=320))

# ---- ground pieces (manual regions of the 1280x720 sheet)
g = Image.open("raw/gulf-desert-ground.png").convert("RGBA")
for i, (x0, x1) in enumerate(((20, 400), (440, 830), (890, 1260)), 1):
    tr = A.clean(g.crop((x0, 70, x1, 260)))
    print(put(tr, f"ground-track-{i}", (80, 80)))
peg = comps_img = None
pegc = g.crop((820, 330, 1010, 680))
print(A.save(pegc, "prop-survey-peg", fit=(20, 44)))

# ---- road reserve hatch: crop exactly 4 line periods each way so it tiles
hatch = g.crop((250, 372, 250 + 304, 372 + 300))
hatch = hatch.resize((80, 80), Image.LANCZOS)
hatch.save(A.OUT / "ground-reserve.webp", "WEBP", quality=88, method=6)
print(hatch.size)
