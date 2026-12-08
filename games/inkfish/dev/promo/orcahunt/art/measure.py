"""Measure every cut sprite for the engine and write art/sprites.json.  Run: python3 measure.py (after cut.py).

Every PNG faces RIGHT. For each id:
  box     [w, h] of the PNG in px
  snout   [x, y]: the front-most point of the head (bow tip for the sailboat), found on the alpha after an opening
          that removes whiskers and rigging, so a whisker never counts as the nose
  tail    [x, y]: the rear-most point (tail tip, hind-flipper tip, stern); for minke and Dall's the fluke notch
  length  snout.x - tail.x in px: the engine scales the sprite so this equals the animal's real length
  belly   y of the underside at mid-body (median bottom of the opened alpha over 35-55% of the length from the tail)
  real_ft the length the kit uses (from script.md)
"""
from __future__ import annotations

import json
import os

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
CUT = os.path.join(HERE, "cut")

REAL_FT: dict[str, float] = {
    "herring": 1.2, "chinook": 3, "otter": 4.5, "otterBack": 4.5, "harbourSeal": 6, "dallsPorpoise": 7.5,
    "bronzeWhaler": 8, "stellerBull": 11, "stellerFemale": 8.5, "sealionPup": 3.5, "elephantSeal": 13,
    "elephantSealFemale": 10, "weddell": 9.5, "minke": 30, "sunfish": 6, "sailboat": 38,
}
FLUKED = {"minke", "dallsPorpoise"}  # cetaceans: length to the fluke notch, not the lobe tip
OPEN_PX = 7  # opening window: strips lines thinner than this (whiskers, stays, the mast stays: the hull is thicker)
EXTRA: dict[str, dict] = {
    # read by eye: the dark boot stripe at the top of the grey antifouled underbody (rows 561-565 at x = 150-300)
    "sailboat": {"waterline": 563},
}
NOTES: dict[str, str] = {
    "sunfish": "length is snout to clavus (not fin tip to fin tip); the sunfish is about as tall as long",
    "sailboat": "snout = bow tip (deck level), tail = transom; length is the hull's overall length; belly = keel bottom",
    "stellerBull": "reared up on its fore-flippers (b6 'rears up'): length is the horizontal span nose to hind flippers",
    "sealionPup": "propped on its fore-flippers on the beach: horizontal span nose to hind flippers",
    "otterBack": "floating on its back: nose to hind feet",
    "minke": "tail = the fluke notch",
    "dallsPorpoise": "tail = the fluke notch",
}


def _opened(alpha: np.ndarray) -> np.ndarray:
    im = Image.fromarray(((alpha > 128) * 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.MinFilter(OPEN_PX)).filter(ImageFilter.MaxFilter(OPEN_PX))) > 0


def _extreme(mask: np.ndarray, right: bool) -> tuple[int, int]:
    cols = np.nonzero(mask.any(axis=0))[0]
    x = int(cols.max() if right else cols.min())
    ys = np.nonzero(mask[:, x])[0]
    return x, int(round(ys.mean()))


def _notch(body: np.ndarray, tx: int, length: int) -> int:
    """The fluke notch: the right-most column near the tail where the edge-on flukes still show as two lobes, + 1."""
    last_split = tx
    for x in range(tx, tx + int(0.15 * length)):
        col = body[:, x].astype(np.int8)
        runs = int((np.diff(np.concatenate([[0], col, [0]])) == 1).sum())
        if runs >= 2:
            last_split = x
    return last_split + 1


def measure(key: str) -> dict:
    im = Image.open(os.path.join(CUT, key + ".png"))
    alpha = np.asarray(im.getchannel("A"))
    body = _opened(alpha)
    sx, sy = _extreme(body, right=True)
    tx, ty = _extreme(body, right=False)
    length = sx - tx
    if key in FLUKED:
        tx = _notch(body, tx, length)
        ty = int(round(np.nonzero(body[:, tx])[0].mean()))
        length = sx - tx
    # belly: the median underside over 35-55% of the length from the tail, so a pectoral or pelvic fin doesn't count
    lows = [int(np.nonzero(body[:, x])[0].max()) for x in range(tx + int(0.35 * length), tx + int(0.55 * length)) if body[:, x].any()]
    entry = {
        "file": f"cut/{key}.png", "box": [im.width, im.height], "snout": [sx, sy], "tail": [tx, ty],
        "length": length, "belly": int(np.median(lows)), "real_ft": REAL_FT.get(key),
    }
    entry.update(EXTRA.get(key, {}))
    if key in NOTES:
        entry["note"] = NOTES[key]
    return entry


def main() -> None:
    keys = sorted(f[:-4] for f in os.listdir(CUT) if f.endswith(".png"))
    out = {"facing": "right", "units": "px in the PNG", "sprites": {k: measure(k) for k in keys}}
    with open(os.path.join(HERE, "sprites.json"), "w") as f:
        json.dump(out, f, indent=2)
    for k, v in out["sprites"].items():
        print(f"{k:20s} box {v['box']}  snout {v['snout']}  tail {v['tail']}  len {v['length']}  belly {v['belly']}")


if __name__ == "__main__":
    main()
