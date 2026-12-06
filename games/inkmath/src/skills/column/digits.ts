import { int, type Rng } from '../../core/rng';

/**
 * Column sums built place by place, so each level gets exactly the exchanges it
 * asks for (no luck). `places` is 3 for Year 3. Ones first: index 0 = ones.
 */
export function addPair(rng: Rng, carryAt: readonly boolean[], bottomPlaces: number, max: number): { top: number; bottom: number } {
  for (let tries = 0; tries < 400; tries++) {
    const top: number[] = [];
    const bottom: number[] = [];
    let carry = 0;
    let ok = true;
    for (let p = 0; p < carryAt.length; p++) {
      const last = p === carryAt.length - 1;
      const t = int(rng, last ? 1 : 0, 9);
      const lo = p < bottomPlaces ? (p === bottomPlaces - 1 ? 1 : 0) : 0;
      const hi = p < bottomPlaces ? 9 : 0;
      const want = carryAt[p]!;
      const options = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((b) => (t + b + carry >= 10) === want);
      if (options.length === 0 || (last && want)) {
        ok = false;
        break;
      }
      const b = options[int(rng, 0, options.length - 1)]!;
      top.push(t);
      bottom.push(b);
      carry = t + b + carry >= 10 ? 1 : 0;
    }
    if (!ok) continue;
    const a = top.reduce((s, d, i) => s + d * 10 ** i, 0);
    const b = bottom.reduce((s, d, i) => s + d * 10 ** i, 0);
    if (a + b <= max) return { top: a, bottom: b };
  }
  throw new Error('no column addition found');
}

/** `borrowAt[p]`: the top digit at place p (before any exchange) is smaller than the bottom digit. */
export function subPair(rng: Rng, borrowAt: readonly boolean[], bottomPlaces: number, opts: { zeroTens?: boolean } = {}): { top: number; bottom: number } {
  for (let tries = 0; tries < 400; tries++) {
    const top: number[] = [];
    const bottom: number[] = [];
    let borrow = 0;
    let ok = true;
    for (let p = 0; p < borrowAt.length; p++) {
      const last = p === borrowAt.length - 1;
      const want = borrowAt[p]!;
      const t = opts.zeroTens && p === 1 ? 0 : int(rng, last ? 1 : 0, 9);
      const lo = p < bottomPlaces ? (p === bottomPlaces - 1 ? 1 : 0) : 0;
      const hi = p < bottomPlaces ? 9 : 0;
      const options = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((b) => (want ? t < b : t >= b && t - borrow >= b));
      if (options.length === 0 || (last && want)) {
        ok = false;
        break;
      }
      const b = options[int(rng, 0, options.length - 1)]!;
      top.push(t);
      bottom.push(b);
      borrow = want || t - borrow < b ? 1 : 0;
    }
    if (!ok) continue;
    const a = top.reduce((s, d, i) => s + d * 10 ** i, 0);
    const b = bottom.reduce((s, d, i) => s + d * 10 ** i, 0);
    if (a - b >= 0) return { top: a, bottom: b };
  }
  throw new Error('no column subtraction found');
}
