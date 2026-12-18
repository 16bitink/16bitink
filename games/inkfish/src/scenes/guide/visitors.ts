import Phaser from 'phaser';
import type { GuideId } from '../../guide';
import { visitorDrawn, type Visitor } from '../../guide/visitors';
import { HAND_FONT, RED_INK } from '../ui';
import { guideCard } from './cards';

/** A round rubber stamp, tilted, with the event's words in it. */
function stamp(scene: Phaser.Scene, text: string, x: number, y: number, s: number): Phaser.GameObjects.Container {
  const r = 23 * s;
  const g = scene.add.graphics();
  g.lineStyle(2.2, 0xa3342b, 0.85).strokeCircle(0, 0, r);
  g.lineStyle(1.1, 0xa3342b, 0.85).strokeCircle(0, 0, r - 4 * s);
  const t = scene.add.text(0, 0, text, { fontFamily: HAND_FONT, fontSize: `${12 * s}px`, color: RED_INK, align: 'center', wordWrap: { width: r * 1.9 } }).setOrigin(0.5).setAlpha(0.9);
  return scene.add.container(x, y, [g, t]).setRotation(-0.3);
}

/** A visitor's card: the fish and the event's stamp when it's been met, else a question mark and when it comes. */
export function visitorCard(scene: Phaser.Scene, v: Visitor, seen: ReadonlySet<string>, x: number, y: number, s: number, onOpen: () => void, size: { w: number; h: number }): Phaser.GameObjects.Container {
  const met = visitorDrawn(v.fish) && seen.has(v.fish);
  const card = guideCard(scene, v.fish as GuideId, met, x, y, s, onOpen);
  if (met) card.add(stamp(scene, v.stamp, size.w * s / 2 - 28 * s, -size.h * s / 2 + 28 * s, s));
  else (card.list[card.list.length - 1] as Phaser.GameObjects.Text).setText(`visits ${v.when}`);
  return card;
}
