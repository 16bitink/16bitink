"""Cuts one long take per speaker into the lines of the story: python3 -I voices.py <folder of takes> [check]. A take is shelly.mp3, moss.mp3, pebble.mp3, tock.mp3 or sleeper.mp3 (ElevenLabs eleven_v4, lines parted by [long pause]).
Writes src/audio/voice/<speaker>-<line>.mp3 and src/sea/voiceTimes.ts. `check` only prints the gaps."""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '../..'); src = sys.argv[1]; check = 'check' in sys.argv
FOUR = ['hello-0', 'hello-1', 'hello-2', 'small', 'waits', 'early', 'thanks-0', 'giant-0', 'giant-1', 'awake', 'after', 'knows']
LINES = {'shelly': FOUR, 'moss': FOUR, 'pebble': FOUR, 'tock': FOUR, 'sleeper': ['0', '1', '2', '3']}
# Every line this loud, so nobody is lost behind the music.
LOUD = -17
def ff(*a): return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *a], capture_output=True, text=True).stderr
times = {}
def clip(job):
    f, out, a, b = job
    cut = f'atrim={a}:{b},asetpts=PTS-STARTPTS'
    loud = json.loads(re.search(r'\{\s*"input_i"[^{}]*\}', ff('-i', f, '-af', f'{cut},loudnorm=I={LOUD}:TP=-1.5:print_format=json', '-f', 'null', '-'))[0])
    up = min(LOUD - float(loud['input_i']), -1.5 - float(loud['input_tp']) + 7)
    ff('-y', '-i', f, '-af', f'{cut},volume={up}dB,alimiter=limit=0.7:level=0,afade=t=in:d=0.02,afade=t=out:st={b-a-0.06}:d=0.06', '-ac', '1', '-ar', '44100', '-b:a', '64k', '-map_metadata', '-1', out)
jobs = []
for who, names in LINES.items():
    f = f'{src}/{who}.mp3'
    log = ff('-i', f, '-af', 'silencedetect=noise=-38dB:d=0.18', '-f', 'null', '-')
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', log); end = int(m[1])*3600 + int(m[2])*60 + float(m[3])
    s = [float(v) for v in re.findall(r'silence_start: (-?[\d.]+)', log)]; e = [float(v) for v in re.findall(r'silence_end: ([\d.]+)', log)] + [end]
    inside = [(a, b) for a, b in zip(s, e) if a > 0.3 and b < end - 0.3]
    by = sorted(inside, key=lambda g: g[0]-g[1]); gaps = sorted(by[:len(names)-1])
    start = next((b for a, b in zip(s, e) if a <= 0.05), 0); stop = next((a for a, b in zip(s, e) if b >= end - 0.1), end)
    cuts = list(zip([start] + [b for _, b in gaps], [a for a, _ in gaps] + [stop]))
    print(who, 'shortest cut', round(min(b-a for a, b in gaps), 2), 'longest kept', round(max([b-a for a, b in by[len(names)-1:]] or [0]), 2))
    for n, (a, b) in zip(names, cuts):
        a, b = max(0, a - 0.06), min(end, b + 0.12); times[f'{who}-{n}'] = round(b - a, 2)
        if check: print(f'  {n:9} {a:6.2f} {b-a:5.2f}'); continue
        jobs.append((f, f'{root}/src/audio/voice/{who}-{n}.mp3', a, b))
with ThreadPoolExecutor(4) as pool: list(pool.map(clip, jobs))
if not check:
    with open(f'{root}/src/sea/voiceTimes.ts', 'w') as o:
        o.write('/** Made by dev/audio/voices.py: how long each spoken line is, in seconds. */\nexport const VOICE_TIMES: Readonly<Record<string, number>> = {\n' + ''.join(f"  '{k}': {v},\n" for k, v in times.items()) + '};\n')
