"""InkCell: turns the ElevenLabs takes (dev/music/raw) into the looping tracks, the ambient beds and the ending: finds where a take best meets its own
start, blends the join, evens the loudness, pads both ends and writes src/audio/music/*.mp3 and src/audio/tracks.ts.
  python3 dev/music/make_loops.py                 -> the tracks, from dev/music/raw/<id>.mp3
  python3 dev/music/make_loops.py --score a.mp3 … -> how well each take would loop, best first"""
import subprocess
import sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
GAME = HERE.parents[1]
OUT = GAME / 'src' / 'audio' / 'music'
RATE = 44100
# Sound kept on either side of the loop, so an encoder's delay never reaches it, seconds.
PAD = 0.5
# Where a loop starts, how far before the end it may stop, and the stretch compared to find the join, seconds.
HEAD = 3.0
SEARCH = (4.0, 22.0)
WINDOW = 5.0
FRAME = 4096
HOP = 882
BANDS = 48
# Track id, its blend at the join (seconds) and its loudness (RMS, dBFS): a calm track blends slowly and sits lower.
TRACKS = (('theme', 2.0, -22.0), ('puddle', 1.5, -21.0), ('tidepool', 2.5, -23.0), ('hotspring', 2.0, -22.0), ('winterpond', 3.0, -24.0), ('oldlake', 3.0, -23.0), ('boss', 0.8, -20.0))
# Ambient beds: the take is short, so a bed is grown from random grains of it (water is the same all over). id, seconds, RMS dBFS.
BEDS = (('puddle', 30.0, -30.0), ('tidepool', 32.0, -30.0), ('hotspring', 28.0, -31.0), ('winterpond', 34.0, -32.0), ('oldlake', 36.0, -31.0))
ENDING = ('ending', 35.0, -21.0)
BED_OUT = GAME / 'src' / 'audio' / 'ambient'
PEAK = 0.95


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 'f32le', '-ac', '2', '-ar', str(RATE), '-'], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).copy()


def spectrum(audio: np.ndarray) -> np.ndarray:
    """The sound through time: one unit vector of log-spaced band levels per frame, so like-sounding frames score near 1."""
    mono = audio.mean(axis=1)
    starts = np.arange(0, len(mono) - FRAME, HOP)
    frames = np.stack([mono[i:i + FRAME] for i in starts]) * np.hanning(FRAME)
    power = np.abs(np.fft.rfft(frames, axis=1)) ** 2
    edges = np.unique(np.geomspace(3, FRAME // 2, BANDS + 1).astype(int))
    bands = np.stack([power[:, a:b].sum(axis=1) for a, b in zip(edges, edges[1:])], axis=1)
    level = np.log1p(bands * 1e3)
    return level / (np.linalg.norm(level, axis=1, keepdims=True) + 1e-9)


def best_join(audio: np.ndarray) -> tuple[int, float]:
    """The sample where the take comes closest to repeating its start, and how close (1 is identical)."""
    sound = spectrum(audio)
    win = int(WINDOW * RATE / HOP)
    want = sound[int(HEAD * RATE / HOP):][:win]
    first = int((len(audio) / RATE - SEARCH[1]) * RATE / HOP)
    last = int((len(audio) / RATE - SEARCH[0]) * RATE / HOP) - win
    scores = [float((want * sound[at:at + win]).sum(axis=1).mean()) for at in range(first, last)]
    at = first + int(np.argmax(scores))
    return nudge(audio, at * HOP), max(scores)


def nudge(audio: np.ndarray, at: int) -> int:
    """`at` moved a hair so the waves themselves line up with the loop's start."""
    mono = audio.mean(axis=1)
    head = int(HEAD * RATE)
    size = RATE // 2
    reach = RATE // 20
    want = mono[head:head + size]
    return at - reach + int(np.argmax([np.dot(want, mono[i:i + size]) for i in range(at - reach, at + reach)]))


def steadiness(audio: np.ndarray) -> float:
    """How far apart the quietest and loudest stretches of the middle are, dB: lower is steadier."""
    chunk = RATE * 5
    levels = [20 * np.log10(np.sqrt(np.mean(audio[i:i + chunk] ** 2)) + 1e-9) for i in range(chunk, len(audio) - chunk, chunk)]
    return float(max(levels) - min(levels))


def encode(x: np.ndarray, dst: Path, kbps: int) -> None:
    """Mono MP3 (stereo is mixed down: the game plays one channel)."""
    mono = x.mean(axis=1) if x.ndim == 2 else x
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '1', '-ar', str(RATE), '-i', '-', '-b:a', f'{kbps}k', str(dst)], input=mono.astype(np.float32).tobytes(), check=True)


def rms_db(x: np.ndarray) -> float:
    return float(20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9))


def level(x: np.ndarray, loudness: float) -> np.ndarray:
    gain = 10 ** (loudness / 20) / np.sqrt(np.mean(x ** 2))
    return x * min(gain, PEAK / np.abs(x).max())


def build(track: str, blend_s: float, loudness: float) -> tuple[float, float]:
    audio = decode(HERE / 'raw' / f'{track}.mp3')
    start = int(HEAD * RATE)
    end, score = best_join(audio)
    blend = int(blend_s * RATE)
    loop = audio[start:end].copy()
    # Equal-power: the take's end gives way to what leads into the loop's start.
    u = np.linspace(0, 1, blend, dtype=np.float32)[:, None]
    loop[-blend:] = loop[-blend:] * np.cos(u * np.pi / 2) + audio[start - blend:start] * np.sin(u * np.pi / 2)
    loop = level(loop, loudness)
    pad = int(PAD * RATE)
    encode(np.concatenate([loop[-pad:], loop, loop[:pad]]), OUT / f'{track}.mp3', 64)
    print(f'{track}: loop {len(loop) / RATE:.1f}s, join {score:.2f}, rms {rms_db(loop):.1f} dB, peak {np.abs(loop).max():.2f}, {(OUT / f"{track}.mp3").stat().st_size // 1024} KB')
    return PAD, PAD + len(loop) / RATE


def build_ending() -> None:
    name, seconds, loudness = ENDING
    audio = decode(HERE / 'raw' / f'{name}.mp3')[:int(seconds * RATE)]
    fade = int(1.5 * RATE)
    audio[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)[:, None]
    audio = level(audio, loudness)
    encode(audio, OUT / f'{name}.mp3', 64)
    print(f'{name}: once, {len(audio) / RATE:.1f}s, rms {rms_db(audio):.1f} dB, {(OUT / f"{name}.mp3").stat().st_size // 1024} KB')


def grow_bed(take: np.ndarray, seconds: float, seed: int) -> np.ndarray:
    """A bed of `seconds` from random grains of a short take (overlap-add, Hann), whose own end crossfades into its start so it loops."""
    rng = np.random.default_rng(seed)
    grain = min(len(take) // 2, int(0.6 * RATE))
    hop = grain // 2
    n = int(seconds * RATE)
    out = np.zeros(n + grain, dtype=np.float32)
    win = np.hanning(grain).astype(np.float32)
    for at in range(0, n, hop):
        src = int(rng.integers(0, len(take) - grain + 1))
        out[at:at + grain] += take[src:src + grain] * win
    out = out[:n]
    fade = int(2.0 * RATE)
    u = np.linspace(0, 1, fade, dtype=np.float32)
    out[-fade:] = out[-fade:] * np.cos(u * np.pi / 2) + out[:fade] * np.sin(u * np.pi / 2)
    return out


def build_bed(name: str, seconds: float, loudness: float) -> tuple[float, float]:
    take = decode(HERE / 'raw' / f'bed_{name}.mp3').mean(axis=1)
    take = take - take.mean()
    loop = level(grow_bed(take, seconds, sum(map(ord, name))), loudness)
    pad = int(PAD * RATE)
    encode(np.concatenate([loop[-pad:], loop, loop[:pad]]), BED_OUT / f'{name}.mp3', 48)
    print(f'bed {name}: loop {len(loop) / RATE:.1f}s, rms {rms_db(loop):.1f} dB, {(BED_OUT / f"{name}.mp3").stat().st_size // 1024} KB')
    return PAD, PAD + len(loop) / RATE


def write_tracks(music: dict[str, tuple[float, float]], beds: dict[str, tuple[float, float]]) -> None:
    lines = ['// Generated by dev/music/make_loops.py: do not edit by hand.']
    lines += [f"import {t} from './music/{t}.mp3?url';" for t in [*music, 'ending']]
    lines += [f"import bed_{t} from './ambient/{t}.mp3?url';" for t in beds]
    lines += ['', f"export type TrackId = {' | '.join(repr(t) for t in [*music, 'ending'])};", f"export type AmbientId = {' | '.join(repr(t) for t in beds)};", '']
    lines += ['export interface Loop {', '  readonly url: string;', '  readonly loopStart: number;', '  /** null: plays once. */', '  readonly loopEnd: number | null;', '}', '']
    lines += ['/** Each music track, with the seconds its loop runs between. */', 'export const MUSIC_TRACKS: Readonly<Record<TrackId, Loop>> = {']
    lines += [f'  {t}: {{ url: {t}, loopStart: {a}, loopEnd: {b:.3f} }},' for t, (a, b) in music.items()]
    lines += ['  ending: { url: ending, loopStart: 0, loopEnd: null },', '};', '']
    lines += ['/** Each chapter\'s ambient bed, looping. */', 'export const AMBIENT_BEDS: Readonly<Record<AmbientId, Loop>> = {']
    lines += [f'  {t}: {{ url: bed_{t}, loopStart: {a}, loopEnd: {b:.3f} }},' for t, (a, b) in beds.items()]
    lines += ['};', '']
    (GAME / 'src' / 'audio' / 'tracks.ts').write_text('\n'.join(lines))


if __name__ == '__main__':
    if sys.argv[1:2] == ['--score']:
        rows = []
        for name in sys.argv[2:]:
            audio = decode(Path(name))
            at, score = best_join(audio)
            rows.append((score, steadiness(audio), at / RATE, name))
        for score, spread, at, name in sorted(rows, reverse=True):
            print(f'{score:.3f} join at {at:5.1f}s, level spread {spread:4.1f} dB  {Path(name).name}')
    else:
        music = {t: build(t, b, l) for t, b, l in TRACKS}
        build_ending()
        write_tracks(music, {n: build_bed(n, s, l) for n, s, l in BEDS})
