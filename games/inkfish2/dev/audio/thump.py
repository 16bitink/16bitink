"""The sounds of the story of the open sea, made from plain waves: python3 thump.py. The thump of a huge heart, and what the four who tell the story play: Shelly's shell horn, the singing seed of Moss, Pebble's ice pipe, and Tock's clock, which stops. Needs numpy and ffmpeg."""
import subprocess
from pathlib import Path
import numpy as np
SR = 44100
OUT = Path(__file__).resolve().parents[2] / 'src/audio/sfx'
def save(name, a, loud):
    a = a * min(loud / np.sqrt((a**2).mean() * len(a) / min(len(a), SR * .5)), .92 / np.abs(a).max())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-b:a', '64k', str(OUT / f'{name}.mp3')], input=a.astype(np.float32).tobytes(), check=True)
def smooth(a, hz):
    f = np.fft.rfft(a); w = np.fft.rfftfreq(len(a), 1 / SR); return np.fft.irfft(f / (1 + (w / hz)**4), len(a))
rng = np.random.default_rng(4)
t = np.arange(int(1.5 * SR)) / SR
hz = 40 + 34 * np.exp(-t * 16)
turn = 2 * np.pi * np.cumsum(hz) / SR
# The higher parts are for small speakers, which cannot play the low one.
body = np.sin(turn) * np.exp(-t * 4.2) + .5 * np.sin(2 * turn) * np.exp(-t * 6.5) + .22 * np.sin(3.02 * turn) * np.exp(-t * 9)
save('thump', smooth((body + smooth(rng.normal(size=len(t)), 160) * 2 * np.exp(-t * 26)) * np.minimum(1, t / .012), 420) * np.minimum(1, (1.5 - t) / .3), .24)
t = np.arange(int(2.3 * SR)) / SR
hz = 147 * (1 - .09 * np.exp(-t * 7)) * (1 + .004 * np.sin(2 * np.pi * 4.6 * t) * np.minimum(1, t))
turn = 2 * np.pi * np.cumsum(hz) / SR
swell = np.minimum(1, t / .22) * np.minimum(1, (2.3 - t) / .8)
tone = sum(np.sin(k * turn + k) / k**1.25 * swell**(1 + k * .16) for k in range(1, 9))
save('horn', smooth(tone + smooth(rng.normal(size=len(t)), 1400) * .1 * swell, 1300), .2)
def notes(long, tones, part):
    a = np.zeros(int(long * SR))
    for at, hz, last in tones:
        s = np.arange(int(last * SR)) / SR; i = int(at * SR); v = part(hz, s, last); a[i:i + len(v)] += v[:len(a) - i]
    return a
# Low, warm tones: no high notes in this sea.
hum = lambda hz, s, last: sum(np.sin(2 * np.pi * hz * k * s * (1 + .0015 * np.sin(2 * np.pi * 5 * s))) * g for k, g in ((1, 1), (2, .28), (3, .1))) * np.minimum(1, s / .16) * np.minimum(1, (last - s) / .5)
save('song', smooth(notes(2.4, ((0, 196, 1.1), (.55, 247, 1.1), (1.1, 294, 1.3)), hum), 1200), .17)
blow = lambda hz, s, last: (np.sin(2 * np.pi * hz * s + .25 * np.sin(2 * np.pi * 5.2 * s) * np.minimum(1, s * 3)) + .16 * np.sin(4 * np.pi * hz * s) + smooth(rng.normal(size=len(s)), 900) * .12) * np.minimum(1, s / .05) * np.minimum(1, (last - s) / .18)
save('pipe', smooth(notes(2.2, ((0, 330, .4), (.36, 392, .4), (.72, 330, .4), (1.08, 440, 1.1)), blow), 1500), .16)
click = lambda hz, s, last: (np.sin(2 * np.pi * hz * s) * np.exp(-s * 34) + .5 * np.sin(2 * np.pi * hz * 2.76 * s) * np.exp(-s * 60)) * np.minimum(1, s / .002)
save('ticks', smooth(notes(2.3, ((0, 520, .3), (.4, 410, .3), (.8, 520, .3), (1.25, 410, .3), (1.8, 260, .5)), click), 2600), .12)
