"""Turns the close-ups from dev/bots/finds.mjs into src/art/finds. Usage: finds.py <folder with PNGs>. Needs Pillow."""
import sys
from pathlib import Path
from PIL import Image

out = Path(__file__).resolve().parents[2] / 'src/art/finds'
for png in sorted(Path(sys.argv[1]).glob('*-*.png')):
    Image.open(png).convert('RGB').resize((208, 208), Image.LANCZOS).save(out / f'{png.stem}.webp', quality=82, method=6)
