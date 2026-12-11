"""Contact sheet of animation frames: python3 contact.py <anim_root> <out.png> [scale]"""
import os, sys
from PIL import Image, ImageDraw

root, out = sys.argv[1], sys.argv[2]
scale = int(sys.argv[3]) if len(sys.argv) > 3 else 3
rows = []
for name in sorted(os.listdir(root)):
    d = os.path.join(root, name)
    if not os.path.isdir(d):
        continue
    for direction in sorted(os.listdir(d)):
        files = sorted(f for f in os.listdir(os.path.join(d, direction)) if f.endswith('.png'))
        rows.append((f'{name}/{direction}', [Image.open(os.path.join(d, direction, f)).convert('RGBA') for f in files]))
cw = max(im.width for _, fr in rows for im in fr)
ch = max(im.height for _, fr in rows for im in fr)
cols = max(len(fr) for _, fr in rows)
sheet = Image.new('RGBA', (80 + cols * cw, len(rows) * (ch + 4)), (52, 58, 78, 255))
dr = ImageDraw.Draw(sheet)
for r, (label, frames) in enumerate(rows):
    dr.text((2, r * (ch + 4) + 2), label, fill=(255, 255, 255, 255))
    for c, im in enumerate(frames):
        sheet.paste(im, (80 + c * cw, r * (ch + 4)), im)
sheet = sheet.resize((sheet.width * scale, sheet.height * scale), Image.NEAREST)
sheet.save(out)
print(out, sheet.size)
