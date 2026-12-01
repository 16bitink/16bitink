"""Clean the torso cut-out for the skinned rig: art/cut/torso.png -> art/cut/torso-clean.png.

The painted torso came with arms hanging at its sides: a dark contour line down each flank and arm-shaped shading
bands. Once the rig raises the real arms those read as a second pair of arms, so this one-time pass removes them:
- the inner flank contour lines (dark, away from the outer silhouette) are inpainted from the fur round them (OpenCV);
- the flank's banded shading is retoned to one smooth side falloff (darker at the outer edge, lighter towards the
  belly): each pixel is scaled by target / local tone (a 21 px median), so the fine fur strokes stay and only the
  bands' tones go.
The outer silhouette ink line, the belly patch and the fur texture are kept. No generated art.
Run: python3 clean_torso.py (from this folder). Needs Pillow, numpy, opencv-python-headless.
"""
import os

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'cut', 'torso.png')
OUT = os.path.join(HERE, 'cut', 'torso-clean.png')

LUM = np.array([0.3, 0.55, 0.15], dtype=np.float32)
#: the flank's tones: at the outer edge and towards the belly (luminance), over this many px from the edge
EDGE_LUM, INNER_LUM, FALL_PX = 82.0, 106.0, 120.0


def smoothstep(e0, e1, x):
    u = np.clip((x - e0) / (e1 - e0), 0, 1)
    return u * u * (3 - 2 * u)


def blur_inside(img, mask, sigma):
    """Gaussian blur that only averages pixels inside `mask` (normalised convolution)."""
    m = mask.astype(np.float32)
    num = cv2.GaussianBlur(img * m[..., None], (0, 0), sigma)
    den = cv2.GaussianBlur(m, (0, 0), sigma)[..., None]
    return num / np.maximum(den, 1e-4)


def main():
    rgba = np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)
    rgb, alpha = rgba[..., :3], rgba[..., 3]
    inside = (alpha > 128).astype(np.uint8)
    # distance from the outer silhouette only: the straight cut at the bottom (under the water) is not an edge
    pad = 200
    padded = np.vstack([inside, np.repeat(inside[-1:], pad, axis=0)])
    dist = cv2.distanceTransform(padded, cv2.DIST_L2, 5)[:-pad]
    h, w = alpha.shape
    ys = np.arange(h, dtype=np.float32)[:, None].repeat(w, axis=1)
    lum = rgb @ LUM

    # the belly patch (light) and the flanks round it
    belly = (cv2.GaussianBlur(lum, (0, 0), 3) > 125) & (dist > 10)
    belly = cv2.morphologyEx(belly.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    belly_soft = cv2.GaussianBlur(cv2.dilate(belly, np.ones((7, 7), np.uint8)).astype(np.float32), (0, 0), 4)
    flank = (1 - np.clip(belly_soft, 0, 1)) * smoothstep(110, 210, ys) * smoothstep(9, 20, dist)

    # 1. the inner contour lines: dark strokes away from the outer silhouette, inpainted
    lines = ((lum < 70) & (dist > 12) & (flank > 0.05)).astype(np.uint8)
    lines = cv2.dilate(lines, np.ones((5, 5), np.uint8))
    bgr = cv2.cvtColor(np.clip(rgb, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR)
    filled = cv2.cvtColor(cv2.inpaint(bgr, lines * 255, 6, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB).astype(np.float32)

    # 2. the bands: retone the flank to a smooth side falloff, keeping the fine fur strokes
    # the local tone: a median (it follows a band's edge as a step, so the ratio leaves no ridge), lightly smoothed
    med = cv2.medianBlur(np.clip(filled, 0, 255).astype(np.uint8), 21).astype(np.float32)
    local = blur_inside(med, inside, 2)
    fur = np.median(filled[(flank > 0.9) & (np.abs(lum - 106) < 8)], axis=0)
    target_lum = EDGE_LUM + (INNER_LUM - EDGE_LUM) * smoothstep(0, FALL_PX, dist)
    target = fur[None, None, :] * (target_lum / (fur @ LUM))[..., None]
    ratio = cv2.GaussianBlur(np.clip(target / np.maximum(local, 1), 0.55, 1.8), (0, 0), 1.5)
    retoned = filled * ratio
    out = filled + (retoned - filled) * flank[..., None]

    result = np.dstack([np.clip(out, 0, 255), alpha]).astype(np.uint8)
    Image.fromarray(result).save(OUT)
    print('wrote', OUT, 'line px', int(lines.sum()), 'fur', fur.astype(int))


if __name__ == '__main__':
    main()
