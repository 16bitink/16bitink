"""Lip-sync mouth sets for the pen-and-ink bear's four talking poses: devstory/art/mouths.py's method, pointed at bearink's cut-outs.

  python3 mouths.py tiles                 # each pose's face 8x on cream paper -> cut/mouth/src/<pose>-tile.png
  python3 mouths.py build <pose> <chart>  # a generated mouth chart (4x2 panels: A B C D E F blink half-blink) -> patches
  python3 mouths.py build-all             # every pose from cut/mouth/src/<pose>-chart.png

Output in cut/mouth/: <pose>-<A..H>.png and mouths.json, read by art.ts (the same layout as Dewy's).
The mouth and eye boxes are given here in pose-PNG pixels and mapped into the panel.
"""
import importlib.util
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('dewy_mouths', HERE.parent.parent / 'devstory' / 'art' / 'mouths.py')
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)

# Face crops (x0, y0, x1, y1), brow to chin, and the mouth / eye boxes, all in pose-PNG pixels (art/cut/<pose>.png),
# measured on bearink's cut-outs (2026-12-01).
POSES = {
    'think': {'face': (130, 30, 420, 300), 'mouth': (250, 172, 345, 240), 'eye': (195, 66, 322, 156)},
    'amazed': {'face': (130, 80, 430, 360), 'mouth': (278, 218, 406, 334), 'eye': (262, 128, 408, 210)},
    'shocked': {'face': (180, 40, 420, 310), 'mouth': (248, 186, 352, 300), 'eye': (230, 80, 362, 152)},
    'dopey': {'face': (150, 40, 410, 280), 'mouth': (192, 148, 352, 264), 'eye': (182, 72, 330, 148)},
}
M.DEWY = HERE / 'cut'
M.OUT = M.DEWY / 'mouth'
M.SRC = M.OUT / 'src'
M.FACE = {k: v['face'] for k, v in POSES.items()}
M.NO_BLINK = set()


def _panel_box(pose, box):
    _, s, (ox, oy) = M.face_panel(pose)
    fx, fy = M.FACE[pose][0], M.FACE[pose][1]
    x0, y0, x1, y1 = box
    return [max(0, round((x0 - fx) * s + ox)), max(0, round((y0 - fy) * s + oy)), min(M.PW, round((x1 - fx) * s + ox)), min(M.PH, round((y1 - fy) * s + oy))]


M.BOXES = {k: (_panel_box(k, v['mouth']), _panel_box(k, v['eye'])) for k, v in POSES.items()}

if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['tiles']:
        M.tiles()
    elif len(a) == 3 and a[0] == 'build':
        M.build(a[1], a[2])
    elif a == ['build-all']:
        for pose in POSES:
            M.build(pose, M.SRC / f'{pose}-chart.png')
    else:
        raise SystemExit(__doc__)
