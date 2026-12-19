"""Export the chunky-cat parts kit for the browser animation test.
Each part is its slot rectangle cut from the inpainted variant, saved as its own PNG, plus parts.json with the
rectangles. Pose parts (closed eyes, open mouth) are exported the same way with their own rectangles.
  python3 anim/export.py  ->  anim/assets/*.png + anim/assets/parts.json"""
import json
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent / 'kit'))
from kit import BASE, SLOTS, variants  # noqa: E402

ASSETS = HERE / 'assets'
POSES = {
    'eyes-closed': ('eyes', (74, 38, 40, 14)),
    'mouth-open': ('mouth', (82, 52, 30, 16)),
    'tailless': ('tail', (8, 8, 32, 52)),
}


def crop(src: Path, rect: tuple[int, int, int, int]) -> Image.Image:
    x, y, w, h = rect
    return Image.open(src).convert('RGBA').crop((x, y, x + w, y + h))


def main() -> None:
    ASSETS.mkdir(exist_ok=True)
    Image.open(BASE).convert('RGBA').save(ASSETS / 'base.png')
    kit_raw = HERE.parent / 'kit' / 'raw'
    slots = {}
    for slot, items in variants().items():
        r = SLOTS[slot]
        names = []
        for name, _ in items:
            src = BASE if name == 'base' else kit_raw / f'{name}.png'
            out = f'{slot}-base' if name == 'base' else name
            crop(src, (r.x, r.y, r.w, r.h)).save(ASSETS / f'{out}.png')
            names.append(out)
        slots[slot] = {'rect': [r.x, r.y, r.w, r.h], 'variants': names}
    poses = {}
    for name, (slot, rect) in POSES.items():
        src = HERE / 'raw' / f'{name}.png'
        if not src.exists():
            raise SystemExit(f'missing pose part {src}')
        crop(src, rect).save(ASSETS / f'{name}.png')
        poses[name] = {'slot': slot, 'rect': list(rect)}
    (ASSETS / 'parts.json').write_text(json.dumps({'slots': slots, 'poses': poses}, indent=1))
    print(f'exported {sum(len(s["variants"]) for s in slots.values())} parts + {len(poses)} poses')


if __name__ == '__main__':
    main()
