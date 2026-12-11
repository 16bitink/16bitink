import Phaser from 'phaser';
import { COLOR } from './config';
import { DEPTH } from './world';

const X = 14;
const Y = 14;

export class Hud {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly hpText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud);
    this.hpText = scene.add.text(X + 134, Y - 3, '', {
      fontFamily: 'ArkPixel', fontSize: '12px', color: '#e8dcc8', stroke: '#05070e', strokeThickness: 3,
    }).setScrollFactor(0).setDepth(DEPTH.hud).setResolution(1);
  }

  private bar(x: number, y: number, w: number, h: number, frac: number, fill: number, shine: number): void {
    const g = this.g;
    g.fillStyle(0x05070e, 0.85).fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle(0x1c2233, 1).fillRect(x - 1, y - 1, w + 2, h + 2);
    g.fillStyle(0x0b0e18, 1).fillRect(x, y, w, h);
    const fw = Math.round(w * Phaser.Math.Clamp(frac, 0, 1));
    g.fillStyle(fill, 1).fillRect(x, y, fw, h);
    g.fillStyle(shine, 1).fillRect(x, y, fw, 1);
    g.fillStyle(0x000000, 0.25).fillRect(x, y + h - 1, fw, 1);
  }

  draw(hp: number, mana: number, manaMax: number): void {
    this.g.clear();
    this.bar(X, Y, 120, 7, hp / 100, COLOR.hp, 0xff9a82);
    this.bar(X, Y + 13, 92, 5, mana / manaMax, COLOR.mana, 0x9fd0ff);
    this.hpText.setText(`${Math.round(hp)}`);
  }
}
