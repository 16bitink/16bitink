import type { Short } from '../short';
import { drawTextLine } from '../captions';
import { faceAt, type SpeechWord } from '../devstory/lipsync';
import { drawPatch, TALKING_POSES, type Art, type ArtKey } from './art';

/**
 * Kit view (`?short=bearfish&kit`): every cut-out on the river, so cut edges and colours show against the real
 * background; the four talking poses lip-sync a fake line and blink. Not recorded.
 */
const LOOP_S = 6;
const KEYS: readonly ArtKey[] = [
  'grab', 'think', 'smart', 'amazed', 'shocked', 'dopey', 'swipe', 'neutral',
  'fish-open', 'fish-shut', 'fish-worried', 'fish-horrified', 'fish-grant', 'fish-sly', 'salmon', 'salmon-flop',
];
const FAKE = 'Mama boo oh well bad tea we too moo hello big eat pop bee oops'.split(' ');
const WORDS: readonly SpeechWord[] = FAKE.map((text, i) => ({ text, start: 0.3 + i * 0.37, end: 0.6 + i * 0.37 }));
const ENVELOPE: readonly number[] = Array.from({ length: LOOP_S * 30 + 1 }, (_, f) => (WORDS.some((w) => f / 30 >= w.start && f / 30 < w.end) ? 0.55 : 0));

export function createBearFishKit(ctx: CanvasRenderingContext2D, art: Art): Short {
  const draw = (t: number): void => {
    ctx.drawImage(art.img.river, 0, 0, 1080, 1920);
    ctx.fillStyle = 'rgba(30, 60, 80, 0.35)';
    ctx.fillRect(0, 0, 1080, 1920);
    KEYS.forEach((key, i) => {
      const cw = 270;
      const ch = 480;
      const cx = (i % 4) * cw + cw / 2;
      const top = Math.floor(i / 4) * ch;
      const img = art.img[key];
      const k = Math.min((cw - 16) / img.naturalWidth, (ch - 60) / img.naturalHeight);
      const w = img.naturalWidth * k;
      const h = img.naturalHeight * k;
      ctx.save();
      ctx.translate(cx - w / 2, top + ch - 46 - h);
      ctx.scale(k, k);
      ctx.drawImage(img, 0, 0);
      let label: string = key;
      if (TALKING_POSES.includes(key)) {
        const face = faceAt(WORDS, ENVELOPE, t, i);
        label = `${key} ${face.eyes ?? face.mouth}`;
        drawPatch(ctx, art, key, 'mouth', face.mouth);
        if (face.eyes) drawPatch(ctx, art, key, 'eye', face.eyes === 'blink' ? 'G' : 'H');
      }
      ctx.restore();
      drawTextLine(ctx, label, cx, top + ch - 12, 30, 700, 1);
    });
  };
  return { loopSeconds: LOOP_S, draw, audio: async () => new Blob([]) };
}
