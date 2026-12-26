"""Turns the raw ElevenLabs takes into the files the game plays. Usage: python3 prep.py RAW_DIR [NAME]. With NAME only that file is made.
Effects: silence cut from the front, so they answer at once, and all brought to one loudness.
Loops: the end is laid over the beginning, a whole number of bars long, with a little extra sound on both sides
so what the mp3 encoder adds there is never heard (see PAD in src/audio/sound.ts)."""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
PAD = 0.2
RAW = Path(sys.argv[1])
ONLY = sys.argv[2] if len(sys.argv) > 2 else None
OUT = Path(__file__).resolve().parents[2] / 'src/audio'
SFX = {'bite1': 'bite1', 'bite2': 'bite2', 'bite3': 'bite3', 'chomp': 'chomp2', 'dash': 'dash', 'hurt': 'hurt', 'leap': 'leap', 'dive': 'dive', 'pearl': 'pearl',
       'grow': 'grow', 'shatter': 'shatter', 'knock': 'knock', 'thunder': 'thunder1', 'fry': 'fry', 'lantern': 'lantern', 'growl': 'growl', 'charge': 'charge', 'win': 'win', 'tap': 'tap2'}
# One sound of two takes. name: ((raw file, start in seconds, loudness), ...)
MIXES = {'door': (('door-stone', 0, 0.075), ('door-chime', 0.12, 0.2))}
# name: (raw file, start, length, overlap), seconds. Music lengths are whole bars at 60, 60 and 90 beats a minute.
LOOPS = {'open': ('calm-open', 4, 76, 4), 'deep': ('calm-deep', 5, 80, 4), 'chase': ('calm-chase', 2, 80, 8 / 3)}
BEDS = {'water': 'bed-water', 'air': 'bed-air'}


def read(name: str, channels: int) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(RAW / f'{name}.mp3'), '-ac', str(channels), '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, channels).astype(np.float64)


def write(path: Path, a: np.ndarray, rate: str) -> None:
    args = ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', str(a.shape[1]), '-i', '-', '-map_metadata', '-1', '-b:a', rate, str(path)]
    subprocess.run(args, input=a.astype(np.float32).tobytes(), check=True)
    print(f'{path.name:14} {len(a) / SR:6.2f} s {path.stat().st_size // 1024:5} KB  peak {np.abs(a).max():.2f}')


def loudness(a: np.ndarray, window: float) -> np.ndarray:
    n = int(window * SR)
    c = np.cumsum(np.insert((a**2).mean(1), 0, 0))
    return np.sqrt((c[n:] - c[:-n]) / n)


def cut(raw: str) -> np.ndarray:
    a = read(raw, 1)
    level = np.abs(a[:, 0]) / np.abs(a).max()
    a = a[max(0, np.flatnonzero(level > 0.05)[0] - 90): np.flatnonzero(level > 0.012)[-1] + int(0.12 * SR)]
    return a.copy()


def effect(name: str, a: np.ndarray) -> None:
    a *= min(0.2 / loudness(a, min(0.1, len(a) / SR / 2)).max(), 0.92 / np.abs(a).max())
    end = min(len(a), int(0.15 * SR))
    a[-end:] *= np.linspace(1, 0, end)[:, None]
    write(OUT / 'sfx' / f'{name}.mp3', a, '64k')


def mix(parts: tuple[tuple[str, float, float], ...]) -> np.ndarray:
    takes = [(int(at * SR), a * level / loudness(a, 0.1).max()) for raw, at, level in parts for a in [cut(raw)]]
    out = np.zeros((max(at + len(a) for at, a in takes), 1))
    for at, a in takes:
        out[at: at + len(a)] += a
    return out


def pad(a: np.ndarray) -> np.ndarray:
    n = int(PAD * SR)
    return np.concatenate([a[-n:], a, a[:n]])


def soften(a: np.ndarray) -> np.ndarray:
    """Single notes that hit hard are turned down before they land, so they swell instead of thump."""
    step = SR // 100
    env = np.sqrt(np.convolve((a[: len(a) // step * step] ** 2).mean(1).reshape(-1, step).mean(1), np.ones(8) / 8, 'same')) + 1e-4
    near = np.lib.stride_tricks.sliding_window_view(np.pad(env, 20, mode='edge'), 41).max(1)
    k = np.hanning(41)
    gain = np.minimum(1, (np.median(near) / near) ** 0.85)
    gain = np.convolve(np.pad(gain, 20, mode='edge'), k / k.sum(), 'valid')
    return a * np.interp(np.arange(len(a)), np.arange(len(gain)) * step, gain)[:, None]


def music(name: str, raw: str, start: float, length: float, over: float) -> None:
    a = read(raw, 2)
    # Louder stretches come most of the way down to the quiet ones, slowly, so a calm track stays calm.
    env = np.sqrt(np.convolve((a[::441] ** 2).mean(1), np.ones(400) / 400, 'same')) + 1e-4
    level = np.interp(np.arange(len(a)), np.arange(len(env)) * 441, (np.median(env) / env) ** 0.75)
    a = a * np.clip(level, 0.2, 2)[:, None]
    a = soften(a)
    s, n, x = (int(v * SR) for v in (start, length, over))
    out = a[s + x: s + n + x].copy()
    k = np.linspace(0, np.pi / 2, x)[:, None]
    out[-x:] = out[-x:] * np.cos(k) + a[s: s + x] * np.sin(k)
    out *= 0.11 / np.sqrt((out**2).mean())
    out /= max(1, np.abs(out).max() / 0.95)
    write(OUT / 'music' / f'{name}.mp3', pad(out), '80k')


def wanted(names: dict) -> list:
    return [(name, value) for name, value in names.items() if ONLY in (None, name)]


for name, raw in wanted(SFX):
    effect(name, cut(raw))
for name, parts in wanted(MIXES):
    effect(name, mix(parts))
for name, args in wanted(LOOPS):
    music(name, *args)
for name, raw in wanted(BEDS):
    a = read(raw, 1)
    write(OUT / 'music' / f'{name}.mp3', pad(a * min(0.08 / np.sqrt((a**2).mean()), 0.95 / np.abs(a).max())), '56k')
