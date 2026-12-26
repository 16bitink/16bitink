// Writes a long-form video's captions (YouTube subtitles) from its narration's word timings (words.ts):
//   node dev/promo/saveSrt.mjs <video dir> "<output .srt under promo/longform>"
// Lines of up to ~42 characters, broken at punctuation, never on screen for more than 5 s.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const MAX_CHARS = 42;
const MAX_S = 5;
const GAP_S = 0.9;

/** The words cut into phrases: at a sentence's end, at a comma once the phrase is long enough, and at a pause. */
function phrasesOf(words, textOf) {
  const phrases = [];
  let phrase = [];
  words.forEach((w, i) => {
    phrase = [...phrase, w];
    const next = words[i + 1];
    const ends = /[.?!…]$/.test(w.text) || (/[,:;]$/.test(w.text) && textOf(phrase).length > 24);
    if (!next || ends || next.start - w.end > GAP_S) {
      phrases.push(phrase);
      phrase = [];
    }
  });
  return phrases;
}

export async function saveSrt(videoDir, outName) {
  const out = path.resolve(here, '../../../../promo/longform', outName);
  const source = await readFile(path.join(here, videoDir, 'words.ts'), 'utf8');
  const words = [...source.matchAll(/w\(("(?:[^"\\]|\\.)*"), ([0-9.]+), ([0-9.]+)(?:, \d+)?\)/g)].map((m) => ({ text: JSON.parse(m[1]), start: Number(m[2]), end: Number(m[3]) }));
  if (words.length === 0) throw new Error('No words found in words.ts');

  const cues = [];
  let line = [];
  const textOf = (ws) => ws.map((w) => w.text).join(' ');
  const flush = () => {
    if (line.length) cues.push({ start: line[0].start, end: line[line.length - 1].end, text: textOf(line) });
    line = [];
  };
  for (const phrase of phrasesOf(words, textOf)) {
    // A long phrase is shared evenly over its lines, so none of them is left with a single word.
    const target = textOf(phrase).length / Math.ceil(textOf(phrase).length / MAX_CHARS);
    for (const w of phrase) {
      const longer = textOf([...line, w]).length;
      const past = line.length > 0 && longer - target > target - textOf(line).length;
      if (line.length && (longer > MAX_CHARS || past || w.end - line[0].start > MAX_S)) flush();
      line = [...line, w];
    }
    flush();
  }

  const stamp = (s) => {
    const ms = Math.round(s * 1000);
    const pad = (n, k = 2) => String(n).padStart(k, '0');
    return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
  };
  const srt = cues.map((c, i) => {
    // Held a beat after the last word, but never over the next line.
    const end = i + 1 < cues.length ? Math.min(c.end + 0.35, cues[i + 1].start - 0.02) : c.end + 0.6;
    return `${i + 1}\n${stamp(c.start)} --> ${stamp(end)}\n${c.text}\n`;
  }).join('\n');
  await mkdir(path.dirname(out), { recursive: true });
  await writeFile(out, srt);
  console.log(`wrote ${path.relative(process.cwd(), out)} (${cues.length} captions)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [dir, name] = process.argv.slice(2);
  if (!dir || !name) throw new Error('usage: saveSrt.mjs <video dir> "<output .srt>"');
  await saveSrt(dir, name);
}
