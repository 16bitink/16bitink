"""Construction site kit (part B, November 29): raw/gulf-site-parts.png, 6 rows (4, 4, 6, 5, 5, 2).
Saved at the sheet's own resolution, trimmed (never upscaled); the game sizes each part by its plan width.
Run from this folder: python3 build_site_parts.py"""
import numpy as np
from PIL import Image
import artlib as A

NAMES = [
    ["hoarding", "hoarding-ns", "post", "gate"],
    ["cabin", "cabin2", "toilet", "tank"],
    ["sand-1", "sand-2", "sand-3", "gravel-1", "gravel-2", "gravel-3"],
    ["steel", "blocks", "cement", "rebar", "formwork"],
    ["bay", "scaffold", "crane-mast", "crane-jib", "crane-hook"],
    ["dirt", "yard"],
]
DECALS = {"dirt", "yard"}


def decal(img, name):
    """A ground decal keeps its feathered alpha (no fringe clean); its outer rim fades to 0 so it has no edge."""
    a = np.array(img.convert("RGBA")).astype(float)
    bb = Image.fromarray(a[..., 3].astype("uint8")).point(lambda v: 255 if v > 3 else 0).getbbox()
    a = a[bb[1]:bb[3], bb[0]:bb[2]]
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    # Elliptic fade: full inside 70% of the radius, 0 at the bbox's ellipse.
    r = np.hypot((xx - w / 2) / (w / 2), (yy - h / 2) / (h / 2))
    a[..., 3] *= np.clip((1 - r) / 0.3, 0, 1)
    im = Image.fromarray(a.astype("uint8"), "RGBA")
    im.save(A.OUT / f"part-site-{name}.webp", "WEBP", quality=88, method=6)
    return im.size


def cut(path, strong=110, dilate=3, grow=9, min_area=20):
    """Like artlib.cut, but labelled on strong alpha (the sheet's faint halos join neighbours), then each part takes
    the faint pixels within `grow` px of its own body (its soft edge), never a neighbour's."""
    from collections import deque
    from PIL import ImageFilter
    im = Image.open(path).convert("RGBA")
    arr = np.array(im)
    S = A.S
    small = Image.fromarray(((arr[..., 3] > strong) * 255).astype(np.uint8)).resize((im.width // S, im.height // S), Image.BOX)
    m = np.array(small.point(lambda v: 255 if v > 30 else 0).filter(ImageFilter.MaxFilter(dilate))) > 0
    lab = np.zeros(m.shape, np.int32)
    n = 0
    for y, x in zip(*np.nonzero(m)):
        if lab[y, x]:
            continue
        n += 1
        q = deque([(y, x)]); lab[y, x] = n
        while q:
            cy, cx = q.popleft()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ny, nx = cy + dy, cx + dx
                if 0 <= ny < m.shape[0] and 0 <= nx < m.shape[1] and m[ny, nx] and not lab[ny, nx]:
                    lab[ny, nx] = n; q.append((ny, nx))
    big = np.array(Image.fromarray(lab.astype(np.int32), "I").resize(im.size, Image.NEAREST))
    comps = []
    for i in range(1, n + 1):
        body = (big == i) & (arr[..., 3] > strong)
        ys, xs = np.nonzero(body)
        if len(ys) < min_area * S * S:
            continue
        near = np.array(Image.fromarray((body * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(2 * grow + 1))) > 0
        x0, x1, y0, y1 = max(0, xs.min() - grow), xs.max() + 1 + grow, max(0, ys.min() - grow), ys.max() + 1 + grow
        sub = arr[y0:y1, x0:x1].copy()
        sub[~near[y0:y1, x0:x1]] = 0
        comps.append(dict(bbox=(x0, y0, x1, y1), img=Image.fromarray(sub), cx=(x0 + x1) / 2, cy=(y0 + y1) / 2, area=len(ys)))
    return comps


if __name__ == "__main__":
    cs = cut("raw/gulf-site-parts.png")
    rows = [len(r) for r in NAMES]
    assert len(cs) == sum(rows), (len(cs), [c["bbox"] for c in cs])
    cs = A.order(cs, rows)
    for name, c in zip([n for r in NAMES for n in r], cs):
        if name in DECALS:
            print(name, decal(c["img"], name))
        else:
            print(name, A.save(c["img"], f"part-site-{name}"))
