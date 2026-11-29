"""Construction lorries that match the game's vehicles (construction round D, November 29): raw/gulf-site-lorries.png,
one generation with the style picture and the game's own v-* vehicles as references. 4 rows (3, 3, 3, 4), noses right,
seen from above like v-truck (the roof square, a strip of the near side).

Every lorry is saved on one common canvas (its nose at the right edge, its body's middle at the canvas's middle), so the
car atlas (src/render/cars/carAtlas.ts) bakes them all at one scale, the truck's length, and a raised bed or a drum
never shifts the body. The mixer's drum is cut on its own and turned in three frames (its middle rolled along the axis:
the spiral band moves as the drum turns) on the drum-less chassis, at the place the complete mixer shows it.
The loader and forklift keep the sheet's scale against the lorries. Run from this folder: python3 build_site_lorries.py"""
import numpy as np
from PIL import Image
import artlib as A
from build_site_parts import cut

NAMES = [
    ["tipper", "tipper-empty", "tipper-up"],
    ["mixer-chassis", "mixer-drum", "mixer"],
    ["flat-steel", "flat-blocks", "flat"],
    ["crane", "crane-cabin", "loader", "forklift"],
]
LORRIES = ["tipper", "tipper-empty", "tipper-up", "flat-steel", "flat-blocks", "flat", "crane", "crane-cabin"]
MACHINES = ["loader", "forklift"]
# Picture px of a lorry's length (v-truck's own).
TRUCK_PX = 232


def body_box(im):
    """The rows of a lorry's body: the bottom edge (its wheels) up by the plain tipper's height."""
    a = np.array(im)[..., 3] > 128
    ys = np.nonzero(a.any(axis=1))[0]
    return ys.min(), ys.max() + 1


def drum_frames(drum, n=3):
    """The drum turning: its middle half rolled along the axis by a third of its span each frame, alpha kept."""
    a = np.array(drum)
    w = a.shape[1]
    x0, x1 = int(w * 0.22), int(w * 0.78)
    out = []
    for k in range(n):
        f = a.copy()
        mid = np.roll(a[:, x0:x1], int((x1 - x0) * k / n), axis=1)
        keep = (a[:, x0:x1, 3:4] > 0) & (mid[..., 3:4] > 0)
        f[:, x0:x1, :3] = np.where(keep, mid[..., :3], a[:, x0:x1, :3])
        out.append(Image.fromarray(f))
    return out


def drum_place(full, chassis, drum):
    """Where the drum sits on the chassis: the offset at which it best matches the complete mixer (both noses right)."""
    F = np.array(full).astype(np.float32)
    D = np.array(drum).astype(np.float32)
    m = D[..., 3] > 200
    best, at = 1e18, (0, 0)
    for oy in range(0, F.shape[0] - D.shape[0] + 1, 2):
        for ox in range(0, F.shape[1] - D.shape[1] + 1, 2):
            diff = np.abs(F[oy:oy + D.shape[0], ox:ox + D.shape[1], :3] - D[..., :3]).sum(axis=2)[m].mean()
            if diff < best:
                best, at = diff, (ox, oy)
    # The complete mixer and the chassis share their nose (right) and bottom edge.
    return at[0] - (full.width - chassis.width), at[1] - (full.height - chassis.height)


def on_canvas(im, W, H, bottom_at):
    """A lorry on the common canvas: nose at the right edge, its bottom edge at `bottom_at`."""
    c = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    c.alpha_composite(im, (W - im.width, bottom_at - im.height))
    return c


if __name__ == "__main__":
    cs = cut("raw/gulf-site-lorries.png")
    rows = [len(r) for r in NAMES]
    assert len(cs) == sum(rows), (len(cs), [c["bbox"] for c in cs])
    cs = A.order(cs, rows)
    p = {name: A.clean(c["img"]) for name, c in zip([n for r in NAMES for n in r], cs)}
    dx, dy = drum_place(p["mixer"], p["mixer-chassis"], p["mixer-drum"])
    for k, d in enumerate(drum_frames(p["mixer-drum"])):
        ch = p["mixer-chassis"]
        # The drum may stand out above the chassis: grow the picture to hold both, nose and bottom kept.
        top = min(0, dy)
        f = Image.new("RGBA", (ch.width, ch.height - top), (0, 0, 0, 0))
        f.alpha_composite(ch, (0, -top))
        f.alpha_composite(d, (dx, dy - top))
        p[f"mixer-{k}"] = f
    lorries = LORRIES + ["mixer-0", "mixer-1", "mixer-2"]
    plain = p["tipper-empty"].height
    W = max(p[n].width for n in lorries)
    rise = max(p[n].height for n in lorries) - plain
    # The body's middle stays the canvas's middle: as much room under the bottom edge as the tallest rises over it.
    H = plain + 2 * rise
    k = TRUCK_PX / W
    for n in lorries:
        im = on_canvas(p[n], W, H, rise + plain)
        im = im.resize((TRUCK_PX, round(H * k)), Image.LANCZOS)
        im.save(A.OUT / f"v-truck-{n}.webp", "WEBP", quality=88, method=6)
        print(n, im.size)
    for n in MACHINES:
        im = p[n].resize((round(p[n].width * k), round(p[n].height * k)), Image.LANCZOS)
        im.save(A.OUT / f"v-truck-{n}.webp", "WEBP", quality=88, method=6)
        print(n, im.size, "plan len", round(im.width / TRUCK_PX, 3), "x truck")
