"""Contact sheet art/kit.png: every cut sprite on mid-blue, (1) at one shared scale by real length, nose to the right,
(2) at equal height so the painting shows.  Run: python3 kit.py (after measure.py)."""
from __future__ import annotations

import json
import os

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
BLUE = (31, 111, 184, 255)
W = 2400
PX_PER_FT = 17.0  # the 38 ft sailboat comes out ~650 px, the 1.2 ft herring ~20 px
ROW_H = 170


def _font(size: int) -> ImageFont.ImageFont:
    try:
        return ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", size)
    except OSError:
        return ImageFont.load_default()


def _place(items: list[tuple[str, Image.Image, str]], width: int, gap: int = 28) -> Image.Image:
    rows: list[list[tuple[str, Image.Image, str]]] = [[]]
    x = gap
    font = _font(18)
    span = lambda it: max(it[1].width, int(font.getlength(f"{it[0]}  {it[2]}")))  # noqa: E731
    for it in items:
        if x + span(it) > width and rows[-1]:
            rows.append([])
            x = gap
        rows[-1].append(it)
        x += span(it) + gap
    heights = [max(im.height for _, im, _ in r) + 44 for r in rows]
    out = Image.new("RGBA", (width, sum(heights) + gap), BLUE)
    draw = ImageDraw.Draw(out)
    y = gap
    for r, rh in zip(rows, heights):
        x = gap
        base = y + rh - 44  # bottoms aligned on a baseline
        for key, im, label in r:
            out.alpha_composite(im, (x, base - im.height))
            draw.text((x, base + 6), f"{key}  {label}", fill=(255, 255, 255, 255), font=font)
            x += span((key, im, label)) + gap
        y += rh
    return out


def main() -> None:
    sprites = json.load(open(os.path.join(HERE, "sprites.json")))["sprites"]
    by_len = sorted(sprites.items(), key=lambda kv: kv[1]["real_ft"])
    scaled, even = [], []
    for key, s in by_len:
        im = Image.open(os.path.join(HERE, s["file"]))
        k = PX_PER_FT * s["real_ft"] / s["length"]
        scaled.append((key, im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS), f"{s['real_ft']} ft"))
        k2 = ROW_H / im.height
        even.append((key, im.resize((round(im.width * k2), ROW_H), Image.LANCZOS), ""))
    top, bottom = _place(scaled, W), _place(even, W)
    kit = Image.new("RGBA", (W, top.height + bottom.height), BLUE)
    kit.alpha_composite(top, (0, 0))
    kit.alpha_composite(bottom, (0, top.height))
    ImageDraw.Draw(kit).line((0, top.height, W, top.height), fill=(255, 255, 255, 120), width=2)
    kit.convert("RGB").save(os.path.join(HERE, "kit.png"))
    print("kit.png", kit.size)


if __name__ == "__main__":
    main()
