"""2x2 contact sheet of one sheet's variations on cream paper: python3 montage.py cat"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw
HERE = Path(__file__).parent
name = sys.argv[1]
files = sorted((HERE / 'raw').glob(f'{name}-*.png'))
W, H = 800, 450
sheet = Image.new('RGB', (W * 2 + 10, H * 2 + 10), (244, 237, 220))
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA'); im.thumbnail((W, H))
    bg = Image.new('RGBA', (W, H), (244, 237, 220, 255)); bg.alpha_composite(im, ((W - im.width) // 2, (H - im.height) // 2))
    ImageDraw.Draw(bg).text((8, 6), f.stem, fill=(200, 0, 0))
    sheet.paste(bg.convert('RGB'), ((i % 2) * (W + 10), (i // 2) * (H + 10)))
(HERE / 'review').mkdir(exist_ok=True)
sheet.save(HERE / 'review' / f'{name}.jpg', quality=85)
print([Image.open(f).size for f in files])
