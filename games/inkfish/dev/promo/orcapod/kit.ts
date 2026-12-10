import type { Short } from '../short';
import { aspect, drawOrca, featureAt, FEATURES, FEET, ORCA_IDS, prepareOrcas } from './art/sprites';
import { CARDS, drawRankCard } from './cards';
import { drawLineup, layout } from './lineup';
import { seabed, underwater } from './stage';
import { big, blow, crown, fact, PAPER, pill, stamp, you } from './ui';

/**
 * The art kit (`?video=orcapod-kit`): every painted sprite at ONE scale on
 * the seabed (YOU at 5 ft 9 in first), each one swimming (bob + tail flex),
 * with its feature points marked (fin tip, head, eye patch, saddle, belly);
 * under them the HUD pieces: the line-up, a rank card, stamps, the crown,
 * a blow. `&only=card` shows every rank card in turn (one per 3 s).
 */

const W = 1920;
const H = 1080;

function drawSprites(ctx: CanvasRenderingContext2D, t: number): void {
  const k = 16;
  const ground = 420;
  seabed(ctx, ground + 2, t);
  you(ctx, 60, ground, 5.75 * k, t);
  let x = 120;
  for (const id of ORCA_IDS) {
    const len = FEET[id] * k;
    const pose = { x: x + len / 2, y: ground - (len * aspect(id)) / 2, len, t, seed: x };
    drawOrca(ctx, id, pose);
    const f = FEATURES[id];
    for (const [pt, c] of [[f.fin, '#ff3b30'], [f.head, '#ffcf33'], [f.eyePatch, '#7fe38c'], [f.saddle, '#c38bff'], [f.belly, '#ffffff']] as const) {
      const p = featureAt(id, pose, pt);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    big(ctx, `${id} ${FEET[id]} FT`, x + len / 2, ground + 40, 22, PAPER, 1, 0, Math.max(len, 120));
    x += len + 24;
  }
  big(ctx, 'ALL AT 16 PX = 1 FT · DOTS: RED FIN · YELLOW HEAD · GREEN EYE PATCH · VIOLET SADDLE · WHITE BELLY', W / 2, 40, 26, PAPER, 1, 0, 1800);
}

function drawPieces(ctx: CanvasRenderingContext2D, t: number): void {
  const lay = layout(40, 1100, 900);
  drawLineup(ctx, t, lay, { reveal: [1, 1, 1, 1, 1, 1], locked: Math.floor(t / 3) % 2 ? 1 : 0, crown: 1, glint: 0.5 + 0.5 * Math.sin(t * 4), youA: 1, labelsA: 1, numberSize: 56, nameSize: 26 });
  drawRankCard(ctx, CARDS[3]!, 1, t, -5, 1160, 470, 720);
  (['MEASURED', 'ESTIMATED', 'REPORTED', 'DISPUTED', 'UNVERIFIED'] as const).forEach((v, i) => stamp(ctx, v, 1250 + (i % 3) * 230, 1000 - Math.floor(i / 3) * 0 + (i > 2 ? 40 : -10), t, -5, 1, 24));
  crown(ctx, 1220, 640, 60, 1, -0.15, 1);
  fact(ctx, 'FIN ~5 FT (1.5 M)', 1160, 760, 1, t, -5, 'MEASURED', { align: 'l' });
  blow(ctx, 1500, 700, 140, t % 2, 0);
  pill(ctx, 'LEVEL 6', 1700, 760, 1, t, { size: 26 });
}

export async function createOrcapodKit(ctx: CanvasRenderingContext2D, only: string | null): Promise<Short> {
  await prepareOrcas();
  await document.fonts.load('400 80px "Luckiest Guy"');
  const draw = (t: number): void => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    underwater(ctx, t);
    if (only === 'card') {
      const i = Math.floor(t / 3) % CARDS.length;
      drawRankCard(ctx, CARDS[i]!, 1, t, Math.floor(t / 3) * 3);
    } else {
      drawSprites(ctx, t);
      drawPieces(ctx, t);
    }
    ctx.restore();
  };
  return { loopSeconds: 18, draw, audio: async () => new Blob([], { type: 'audio/wav' }) };
}
