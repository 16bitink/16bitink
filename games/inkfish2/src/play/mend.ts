import { maxHearts, type World } from './world';

const MEND = 25;

/** The Warm heart: a lost life grows back by itself. */
export function makeMend(w: World, back: () => void): (dt: number) => void {
  let mend = 0;
  return (dt) => {
    if (!w.own.regrow || w.hearts >= maxHearts(w)) return void (mend = 0);
    if ((mend += dt) < MEND) return;
    mend = 0;
    w.hearts++;
    w.you.flash = 1;
    back();
  };
}
