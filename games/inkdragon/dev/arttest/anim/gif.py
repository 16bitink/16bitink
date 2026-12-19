"""Turn recorded frames into review GIFs: anim/frames/<mode>/*.png -> review/anim-<mode>.gif (20 fps)."""
from pathlib import Path

from PIL import Image

HERE = Path(__file__).parent
REVIEW = HERE.parent / 'review'
FRAME_MS = 50


def main() -> None:
    for d in sorted((HERE / 'frames').iterdir()):
        frames = [Image.open(f).convert('RGB') for f in sorted(d.glob('*.png'))]
        if not frames:
            continue
        pal = frames[len(frames) // 2].quantize(colors=255, method=Image.Quantize.MEDIANCUT)
        out = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
        path = REVIEW / f'anim-{d.name}.gif'
        out[0].save(path, save_all=True, append_images=out[1:], duration=FRAME_MS, loop=0, optimize=True)
        print(f'{path.name}: {len(out)} frames, {path.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()
