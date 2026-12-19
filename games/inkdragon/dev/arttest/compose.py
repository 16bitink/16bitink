"""Builds monsters from cut bodies + parts at every growth stage, next to the painted-whole target.
  python3 compose.py   ->  review/composed.jpg
Rule under test: every part sits BEHIND the body with its flat base tucked inside the body outline,
so no cut edge shows. Hatchling wears the bud; Young/Adult/Apex wear the full part at a stage scale;
Apex adds a soft glow behind each part (the 'flourish' layer)."""
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

HERE = Path(__file__).parent
CUT = HERE / 'cut'
PAPER = (244, 237, 220, 255)
RESAMPLE = Image.LANCZOS  # NEAREST for pixel art
STAGES = ('Hatchling', 'Young', 'Adult', 'Apex')
# part height as a share of the body's height, per stage (bud on stage 1)
STAGE_SCALE = (0.30, 0.26, 0.30, 0.30)


@dataclass(frozen=True)
class Slot:
    part: str
    at: tuple[float, float]      # anchor on the body, as fractions of its width and height
    base: tuple[float, float]    # the part's base point, as fractions of the part's width and height
    size: float                  # part height relative to STAGE_SCALE
    angle: float = 0.0           # counter-clockwise degrees


# Anchors read off review/grid.jpg (cut bodies, facing right).
CAT = [
    [Slot('horns', (0.66, 0.16), (0.92, 0.75), 1.0), Slot('flame', (0.08, 0.46), (0.95, 0.6), 1.0, -20)],
    [Slot('horns', (0.70, 0.22), (0.92, 0.75), 1.0), Slot('flame', (0.08, 0.44), (0.95, 0.6), 1.2, -25)],
    [Slot('horns', (0.74, 0.19), (0.92, 0.75), 0.9), Slot('flame', (0.07, 0.86), (0.95, 0.6), 1.1, -45)],
    [Slot('horns', (0.76, 0.20), (0.92, 0.75), 0.8), Slot('flame', (0.05, 0.70), (0.95, 0.6), 1.0, -35)],
]
FROG = [
    [Slot('wings', (0.42, 0.30), (0.92, 0.7), 1.5), Slot('ice', (0.30, 0.34), (0.5, 0.95), 1.3, 30)],
    [Slot('wings', (0.42, 0.22), (0.92, 0.7), 1.6), Slot('ice', (0.26, 0.30), (0.5, 0.95), 1.3, 35)],
    [Slot('wings', (0.42, 0.18), (0.92, 0.7), 1.6), Slot('ice', (0.24, 0.27), (0.5, 0.95), 1.3, 38)],
    [Slot('wings', (0.44, 0.13), (0.92, 0.7), 1.5), Slot('ice', (0.22, 0.24), (0.5, 0.95), 1.2, 35)],
]

def part_image(name: str, stage: int, body_h: int, slot: Slot) -> Image.Image:
    im = Image.open(CUT / f'{name}-{"bud" if stage == 0 else "full"}.png').convert('RGBA')
    h = max(8, round(body_h * STAGE_SCALE[stage] * slot.size))
    return im.resize((max(1, round(im.width * h / im.height)), h), RESAMPLE)


def glow(im: Image.Image) -> Image.Image:
    """A soft gold halo the shape of the part (Apex flourish)."""
    alpha = im.getchannel('A').filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(8))
    halo = Image.new('RGBA', im.size, (235, 180, 60, 0))
    halo.putalpha(alpha.point(lambda v: int(v * 0.7)))
    return halo


def build(family: str, stage: int, slots: list[Slot]) -> Image.Image:
    return build_with(Image.open(CUT / f'{family}-{stage + 1}.png').convert('RGBA'), stage, slots)


def build_with(body: Image.Image, stage: int, slots: list[Slot]) -> Image.Image:
    pad = body.height
    canvas = Image.new('RGBA', (body.width + 2 * pad, body.height + 2 * pad), (0, 0, 0, 0))
    for slot in slots:
        p = part_image(slot.part, stage, body.height, slot)
        # rotate around the base point: pad onto a square centred on the base, then rotate
        bx, by = slot.base[0] * p.width, slot.base[1] * p.height
        r = int(max(bx, p.width - bx, by, p.height - by)) + 2
        sq = Image.new('RGBA', (2 * r, 2 * r), (0, 0, 0, 0))
        sq.alpha_composite(p, (int(r - bx), int(r - by)))
        sq = sq.rotate(slot.angle, resample=Image.NEAREST if RESAMPLE == Image.NEAREST else Image.BICUBIC)
        x = int(pad + slot.at[0] * body.width - r)
        y = int(pad + slot.at[1] * body.height - r)
        if stage == 3:
            canvas.alpha_composite(glow(sq), (x, y))
        canvas.alpha_composite(sq, (x, y))
    canvas.alpha_composite(body, (pad, pad))
    return canvas.crop(canvas.getbbox())


def row(family: str, slots: list[list[Slot]], target: Image.Image, height: int) -> Image.Image:
    """Four composed stages on one baseline at their true relative sizes, then the painted target."""
    built = [build(family, i, s) for i, s in enumerate(slots)]
    scale = height / max(b.height for b in built)
    built = [b.resize((round(b.width * scale), round(b.height * scale)), Image.LANCZOS) for b in built]
    gap = 40
    tw = round(target.width * height / target.height)
    w = sum(b.width for b in built) + tw + gap * 6
    out = Image.new('RGBA', (w, height + 50), PAPER)
    d = ImageDraw.Draw(out)
    x = gap
    for name, b in zip(STAGES, built):
        out.alpha_composite(b, (x, height - b.height + 10))
        d.text((x, height + 20), name, fill=(60, 60, 60))
        x += b.width + gap
    d.line([(x, 10), (x, height)], fill=(180, 160, 140), width=2)
    x += gap
    out.alpha_composite(target.resize((tw, height), Image.LANCZOS), (x, 10))
    d.text((x, height + 20), 'painted whole (target)', fill=(60, 60, 60))
    return out


def target_halves() -> tuple[Image.Image, Image.Image]:
    t = Image.open(HERE / 'raw' / 'target-1.png').convert('RGBA')
    left, right = t.crop((0, 0, t.width // 2, t.height)), t.crop((t.width // 2, 0, t.width, t.height))
    return left.crop(left.getbbox()), right.crop(right.getbbox())


if __name__ == '__main__':
    cat_t, frog_t = target_halves()
    rows = [row('cat', CAT, cat_t, 360), row('frog', FROG, frog_t, 360)]
    sheet = Image.new('RGBA', (max(r.width for r in rows), sum(r.height for r in rows)), PAPER)
    y = 0
    for r in rows:
        sheet.alpha_composite(r, (0, y))
        y += r.height
    (HERE / 'review').mkdir(exist_ok=True)
    sheet.convert('RGB').save(HERE / 'review' / 'composed.jpg', quality=88)
    print(sheet.size)
