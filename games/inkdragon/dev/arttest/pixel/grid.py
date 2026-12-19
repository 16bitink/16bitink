"""Contact sheet of PixelLab candidates, scaled up x3 nearest-neighbour: python3 pixel/grid.py <name> [cols]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
HERE = Path(__file__).parent
name, cols = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 4
files = sorted((HERE / 'raw').glob(f'{name}-*.png'), key=lambda f: int(f.stem.split('-')[-1]))
ims = [Image.open(f).convert('RGBA') for f in files]
w, h = ims[0].size; k = 3 if w >= 128 else 4
rows = (len(ims) + cols - 1) // cols
out = Image.new('RGB', (cols * (w * k + 10), rows * (h * k + 10)), (244, 237, 220))
for i, im in enumerate(ims):
    bg = Image.new('RGBA', im.size, (244, 237, 220, 255)); bg.alpha_composite(im)
    big = bg.resize((w * k, h * k), Image.NEAREST)
    ImageDraw.Draw(big).text((3, 3), str(i), fill=(200, 0, 0))
    out.paste(big.convert('RGB'), ((i % cols) * (w * k + 10), (i // cols) * (h * k + 10)))
out.save(HERE.parent / 'review' / f'pixel-{name}.jpg', quality=90)
