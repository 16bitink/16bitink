"""Long-form #13: cut lines out of the finished narration without re-voicing (2026-12-10).

The owner asked to drop lines that point ahead ("hold on to that word", "stay to the end", "remember those two
sons?"): they sound scripted. Every cut is a whole sentence, so the takes are kept and the sentences are removed
from the assembled track. Run from orcapod/: python3 takes/cuts.py

Inputs: takes/voice-full.mp3 and takes/words-full.ts (voice.mp3 and words.ts as assemble.sh + makeWords.py made
them). Outputs: voice.mp3 and words.ts with the CUTS removed and every later time shifted back. Each cut runs
from just before the sentence's first word to just before the next kept word, so the pause that came before
the cut sentence is the pause before the next one; a cut at the end of a block runs from just after the last
kept word to the block's end, so the gap to the next block is unchanged. Both edges snap into the nearest
the quietest 20 ms between the two words, checked to be below MAX_EDGE_DB, with a 6 ms fade either side of each join.
"""
from __future__ import annotations

import json
import re
import subprocess

import numpy as np

# (block, 1-based as in script.md; first words of the sentence cut; first words of the next kept sentence or None)
CUTS = (
    (1, 'stay to the end', 'but first'),
    (6, "if you're a girl", "if you're a boy"),
    (8, 'hold on to that word', None),
    (9, 'now remember those two', 'boys welcome back'),
    (11, 'which makes the next', None),
    (13, 'but instead of more', None),
    (14, 'and remember these orcas', 'another study followed'),
)
FULL_MP3 = 'takes/voice-full.mp3'
FULL_TS = 'takes/words-full.ts'
RATE = 16000
SLACK = 0.06
MAX_EDGE_DB = -38  # a join louder than this is inside a word: stop
FADE = 0.006

WORD_RE = re.compile(r'  w\((".*?"), ([\d.]+), ([\d.]+), (\d+)\),')
SEC_RE = re.compile(r'  \{ start: ([\d.]+), end: ([\d.]+) \},')


def bare(s: str) -> str:
    return re.sub(r"[^a-z0-9']", '', s.lower())


def find(words: list, block: int, phrase: str) -> int:
    want = [bare(x) for x in phrase.split()]
    for i, w in enumerate(words):
        if w[3] != block - 1:
            continue
        if all(i + k < len(words) and bare(words[i + k][0]) == x for k, x in enumerate(want)):
            return i
    raise SystemExit(f'block {block}: "{phrase}" not found')


def load_pcm() -> np.ndarray:
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', FULL_MP3, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(pcm, np.int16).astype(np.float32) / 32768


def quietest(x: np.ndarray, a: float, b: float) -> float:
    """The middle of the quietest 20 ms window between a and b (searched a little past both: word edges are loose)."""
    a, b = a - SLACK, b + SLACK
    win = int(0.02 * RATE)
    best, best_e = (a + b) / 2, float('inf')
    for k in range(int(a * RATE), int(b * RATE) - win, int(0.005 * RATE)):
        e = float((x[k:k + win] ** 2).mean())
        if e < best_e:
            best, best_e = (k + win / 2) / RATE, e
    return best


def db(x: np.ndarray, t: float) -> float:
    s = x[int((t - 0.015) * RATE):int((t + 0.015) * RATE)]
    return 20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9)


def main() -> None:
    src = open(FULL_TS).read()
    words = [[json.loads(m.group(1)), float(m.group(2)), float(m.group(3)), int(m.group(4))] for m in WORD_RE.finditer(src)]
    secs = [[float(m.group(1)), float(m.group(2))] for m in SEC_RE.finditer(src)]
    total = float(re.search(r'VOICE_S = ([\d.]+)', src).group(1))
    x = load_pcm()
    cuts: list[tuple[float, float]] = []
    for block, first, nxt in CUTS:
        i = find(words, block, first)
        a = quietest(x, words[i - 1][2], words[i][1])
        if nxt is None:
            b = secs[block - 1][1]
            secs[block - 1][1] = a
        else:
            j = find(words, block, nxt)
            b = quietest(x, words[j - 1][2], words[j][1])
        for edge in (a, b) if nxt else (a,):
            if db(x, edge) > MAX_EDGE_DB:
                raise SystemExit(f'block {block}: the join at {edge:.3f} s is {db(x, edge):.1f} dB, inside a word')
        cuts.append((a, b))
        print(f'block {block:2d}: cut {a:8.3f}-{b:8.3f} ({b - a:5.2f} s): {" ".join(w[0] for w in words if a <= w[1] < b)}')
    cuts.sort()

    def shift(t: float) -> float:
        return t - sum(min(b, t) - a for a, b in cuts if t > a)

    kept = [w for w in words if not any(a <= w[1] < b for a, b in cuts)]
    for w in kept:
        w[1], w[2] = round(shift(w[1]), 3), round(shift(w[2]), 3)
    secs = [[shift(a), shift(b)] for a, b in secs]
    new_total = shift(total)

    keep, prev = [], 0.0
    for a, b in cuts:
        keep.append((prev, a))
        prev = b
    keep.append((prev, total))
    parts, labels = [], []
    for k, (a, b) in enumerate(keep):
        fi = f'afade=t=in:d={FADE},' if k else ''
        fo = f',afade=t=out:st={b - a - FADE:.4f}:d={FADE}' if k < len(keep) - 1 else ''
        parts.append(f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS,{fi}anull{fo}[p{k}]')
        labels.append(f'[p{k}]')
    graph = ';'.join(parts) + ';' + ''.join(labels) + f'concat=n={len(keep)}:v=0:a=1[out]'
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', FULL_MP3, '-filter_complex', graph,
                    '-map', '[out]', '-c:a', 'libmp3lame', '-b:a', '192k', 'voice.mp3'], check=True)

    head = src[:src.index('export const VOICE_S')]
    head = head.replace(' * Generated by takes/makeWords.py', ' * Lines cut afterwards by takes/cuts.py (see CUTS there; the full track is takes/voice-full.mp3).\n * Generated by takes/makeWords.py')
    out = head + f'export const VOICE_S = {new_total:.3f};\n\nexport const SECTIONS: readonly Section[] = [\n'
    out += ''.join(f'  {{ start: {a:.3f}, end: {b:.3f} }},\n' for a, b in secs) + '];\n\n'
    out += 'const w = (text: string, start: number, end: number, section: number): Word => ({ text, start, end, section });\n\n'
    out += 'export const WORDS: readonly Word[] = [\n' + ''.join(f'  w({json.dumps(t)}, {a:g}, {b:g}, {s}),\n' for t, a, b, s in kept) + '];\n'
    open('words.ts', 'w').write(out)
    print(f'track {total:.2f} s -> {new_total:.2f} s, {len(words) - len(kept)} words cut')


if __name__ == '__main__':
    main()
