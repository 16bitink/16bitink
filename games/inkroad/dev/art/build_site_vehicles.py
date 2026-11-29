"""Construction vehicles and workers (part B, November 29): raw/gulf-site-vehicles.png, 5 rows (4, 4, 3, 3, 5).
Top-down vehicles nose right, all at the sheet's one scale; saved trimmed at the sheet's own resolution, and each part's
box on the sheet printed (src/render/site/vehicleKit.ts places a bed or drum on its chassis from these boxes).
Run from this folder: python3 build_site_vehicles.py"""
import artlib as A
from build_site_parts import cut

NAMES = [
    ["tipper", "tipper-bed-0", "tipper-bed-1", "tipper-bed-2"],
    ["mixer", "mixer-drum-0", "mixer-drum-1", "mixer-drum-2"],
    ["flatbed-steel", "flatbed-blocks", "flatbed"],
    ["loader", "forklift-load", "forklift"],
    ["worker-walk-0", "worker-walk-1", "worker-walk-2", "worker-walk-3", "worker-stand"],
]

if __name__ == "__main__":
    cs = cut("raw/gulf-site-vehicles.png")
    rows = [len(r) for r in NAMES]
    assert len(cs) == sum(rows), (len(cs), [c["bbox"] for c in cs])
    cs = A.order(cs, rows)
    for name, c in zip([n for r in NAMES for n in r], cs):
        im = A.clean(c["img"])
        bb = c["img"].getbbox()
        x0, y0 = c["bbox"][0] + bb[0], c["bbox"][1] + bb[1]
        # The lorries and machines of this sheet are replaced by build_site_lorries.py (painted like the game's vehicles).
        if not name.startswith("worker"):
            continue
        A.save(c["img"], f"part-site-{name}")
        print(f"'{name}': [{x0}, {y0}, {im.width}, {im.height}],")
