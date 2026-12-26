"""For assemble.sh: prints the ffmpeg filter that trims and tightens one take, and records the kept spans
in takes/cuts.json. Usage: python3 cuts.py c01 1.06"""
import json, os, re, subprocess, sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))
take, tempo = sys.argv[1], sys.argv[2]
path = f'takes/{take}.mp3'
err = subprocess.run(['ffmpeg', '-hide_banner', '-i', path, '-af', 'silencedetect=n=-45dB:d=0.08', '-f', 'null', '-'],
                     capture_output=True, text=True, check=True).stderr
length = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path],
                              capture_output=True, text=True, check=True).stdout)
starts = [max(0.0, float(x)) for x in re.findall(r'silence_start: (-?[\d.]+)', err)]
ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
ends += [length] * (len(starts) - len(ends))
silences = list(zip(starts, ends))

head = next((b for a, b in silences if a < 0.02), 0.0)
tail = next((a for a, b in silences if b > length - 0.05), length)
spans, at = [], head
for a, b in silences:
    if a > head and b < tail and b - a > 0.45:
        spans.append((at, a + 0.175))
        at = b - 0.175
spans.append((at, tail))

cuts = json.load(open('takes/cuts.json')) if os.path.exists('takes/cuts.json') else {}
cuts[take] = {'spans': spans, 'silences': silences}
json.dump(cuts, open('takes/cuts.json', 'w'))

parts = [f'[0:a]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[s{i}]' for i, (a, b) in enumerate(spans)]
labels = ''.join(f'[s{i}]' for i in range(len(spans)))
print(';'.join(parts + [f'{labels}concat=n={len(spans)}:v=0:a=1,atempo={tempo}[out]']))
