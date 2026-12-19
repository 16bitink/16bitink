"""12 adult monsters at the same size, to judge variety: python3 variety.py <style>
style 'painted' uses cut/ (gpt-image); 'pixel' uses pixel/cut/ (PixelLab).
Variety comes from: family x parts per slot x colour (hue/saturation shift of the body only)."""
import colorsys
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

import compose
from compose import Slot

HERE = Path(__file__).parent
PAPER = (244, 237, 220, 255)

# Slot anchors for the ADULT body (stage index 2), per family: (at, base, size, angle)
CAT_SLOTS = {
    'horns': Slot('horns', (0.74, 0.19), (0.92, 0.75), 0.9),
    'flame': Slot('flame', (0.07, 0.86), (0.95, 0.6), 1.1, -45),
    'wings': Slot('wings', (0.48, 0.30), (0.92, 0.7), 1.2),
    'ice': Slot('ice', (0.40, 0.33), (0.5, 0.95), 0.7, -5),
}
FROG_SLOTS = {
    'horns': Slot('horns', (0.62, 0.10), (0.92, 0.75), 0.8),
    'wings': Slot('wings', (0.42, 0.18), (0.92, 0.7), 1.6),
    'ice': Slot('ice', (0.24, 0.27), (0.5, 0.95), 1.3, 38),
}
PIXEL_CAT_SLOTS = {
    'horns': Slot('horns', (0.72, 0.20), (0.85, 0.8), 0.9),
    'flame': Slot('flame', (0.06, 0.86), (0.97, 0.5), 1.0, -40),
    'wings': Slot('wings', (0.48, 0.40), (0.9, 0.75), 1.3),
    'ice': Slot('ice', (0.42, 0.44), (0.5, 0.95), 0.8, -8),
}
PIXEL_FROG_SLOTS = {
    'horns': Slot('horns', (0.55, 0.08), (0.85, 0.8), 0.8),
    'wings': Slot('wings', (0.40, 0.28), (0.9, 0.75), 1.6),
    'ice': Slot('ice', (0.24, 0.36), (0.5, 0.95), 1.1, 40),
}
# (family, parts, hue shift in degrees, saturation factor, label)
LINEUP = [
    ('cat', [], 0, 1.0, 'plain'),
    ('cat', ['horns'], 0, 1.0, 'horns'),
    ('cat', ['flame'], 25, 1.6, 'flame, sand'),
    ('cat', ['horns', 'wings'], 200, 1.4, 'horns+wings, rust'),
    ('cat', ['ice', 'flame'], 140, 1.2, 'ice+flame, violet'),
    ('cat', ['wings'], 60, 0.4, 'wings, pale'),
    ('frog', [], 0, 1.0, 'plain'),
    ('frog', ['wings'], 0, 1.0, 'wings'),
    ('frog', ['ice'], 70, 1.0, 'ice, teal'),
    ('frog', ['horns'], -60, 1.3, 'horns, ochre'),
    ('frog', ['horns', 'wings'], 150, 0.9, 'horns+wings, plum'),
    ('frog', ['ice', 'wings'], 110, 1.2, 'ice+wings, blue'),
]


def recolour(im: Image.Image, hue: float, sat: float) -> Image.Image:
    """Shift hue and scale saturation of coloured pixels; ink (dark, grey) lines stay as they are."""
    a = np.asarray(im).astype(np.float32) / 255
    rgb, alpha = a[..., :3], a[..., 3:]
    flat = rgb.reshape(-1, 3)
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in flat])
    hsv[:, 0] = (hsv[:, 0] + hue / 360) % 1
    hsv[:, 1] = np.clip(hsv[:, 1] * sat, 0, 1)
    out = np.array([colorsys.hsv_to_rgb(*p) for p in hsv]).reshape(rgb.shape)
    return Image.fromarray((np.concatenate([out, alpha], axis=-1) * 255).astype(np.uint8), 'RGBA')


def monster(style_dir: Path, family: str, parts: list[str], hue: float, sat: float) -> Image.Image:
    compose.CUT = style_dir
    pixel = 'pixel' in str(style_dir)
    compose.RESAMPLE = Image.NEAREST if pixel else Image.LANCZOS
    slots = {('cat', False): CAT_SLOTS, ('frog', False): FROG_SLOTS,
             ('cat', True): PIXEL_CAT_SLOTS, ('frog', True): PIXEL_FROG_SLOTS}[(family, pixel)]
    body = Image.open(style_dir / f'{family}-3.png').convert('RGBA')
    if hue or sat != 1.0:
        body = recolour(body, hue, sat)
    built = compose.build_with(body, 2, [slots[p] for p in parts if p in slots])
    return built


def sheet(style: str) -> None:
    style_dir = HERE / ('cut' if style == 'painted' else 'pixel/cut')
    cell, cols = 300, 6
    out = Image.new('RGBA', (cell * cols, (cell + 30) * 2), PAPER)
    d = ImageDraw.Draw(out)
    for i, (fam, parts, hue, sat, label) in enumerate(LINEUP):
        m = monster(style_dir, fam, parts, hue, sat)
        s = (cell - 30) / max(m.width, m.height)
        m = m.resize((round(m.width * s), round(m.height * s)), Image.NEAREST if style == 'pixel' else Image.LANCZOS)
        x, y = (i % cols) * cell, (i // cols) * (cell + 30)
        out.alpha_composite(m, (x + (cell - m.width) // 2, y + cell - m.height - 5))
        d.text((x + 10, y + cell + 5), label, fill=(70, 70, 70))
    out.convert('RGB').save(HERE / 'review' / f'{style}-lineup.jpg', quality=88)


if __name__ == '__main__':
    sheet(sys.argv[1] if len(sys.argv) > 1 else 'painted')
