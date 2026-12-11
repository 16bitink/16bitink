import { NO_INPUT, type Flint, type Input } from './actors';
import { PLATEAU, SLAB_B } from './config';

/**
 * ?demo=1: a fixed sequence for the clip. Run, jump to the ledge, cast at the rat,
 * jump the gap and call its shadow. Steps advance on Flint's position, not on frame counts,
 * so the clip plays the same at any frame rate.
 */
export class Demo {
  private step = 0;
  private wait = 0;
  done = false;

  next(flint: Flint, ratDead: boolean, dt: number): Input {
    this.wait += dt;
    const go = (n: number) => { this.step = n; this.wait = 0; };
    switch (this.step) {
      case 0: // a breath at the start
        if (this.wait > 0.5) go(1);
        return NO_INPUT;
      case 1: // run right to the take-off point
        if (flint.x >= SLAB_B.x0 - 70) { go(2); return { ...NO_INPUT, right: true, jump: true }; }
        return { ...NO_INPUT, right: true };
      case 2: // in the air, land on the ledge, run to its lip
        if (flint.grounded && flint.y === SLAB_B.y && flint.x >= SLAB_B.x1 - 70) { go(3); return NO_INPUT; }
        return { ...NO_INPUT, right: true };
      case 3: // face the rat, cast
        if (this.wait > 0.45) { go(4); return { ...NO_INPUT, cast: true }; }
        return NO_INPUT;
      case 4: // wait for the hit
        if (ratDead && this.wait > 0.9) go(5);
        return NO_INPUT;
      case 5: // run and jump the gap
        if (flint.x >= SLAB_B.x1 - 6) { go(6); return { ...NO_INPUT, right: true, jump: true }; }
        return { ...NO_INPUT, right: true };
      case 6: // land on the plateau
        if (flint.grounded && flint.y === PLATEAU.y && this.wait > 0.2) { go(7); return NO_INPUT; }
        return { ...NO_INPUT, right: flint.x < PLATEAU.x0 + 30 };
      case 7: // call the shadow
        if (this.wait > 0.25) { go(8); return { ...NO_INPUT, call: true }; }
        return NO_INPUT;
      default:
        this.done = true;
        return NO_INPUT;
    }
  }
}
