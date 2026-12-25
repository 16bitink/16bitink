/** Gives a fish another colour without losing its pattern: all hues turn together, so fins, stripes and eyes still differ from the body. Plain numbers, so a test can check them. */
type Hsl = [h: number, s: number, l: number];

export function toHsl(r: number, g: number, b: number): Hsl {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const d = max - min;
  const l = (max + min) / 2;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max * 255 === r ? ((g - b) / 255 / d + 6) % 6 : max * 255 === g ? (b - r) / 255 / d + 2 : (r - g) / 255 / d + 4;
  return [h * 60, s, l];
}
const channel = (h: number, s: number, l: number, n: number): number => {
  const k = (n + h / 30) % 12;
  return (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255;
};
/** The way from one hue to another, -180 to 180. */
const turn = (from: number, to: number): number => ((to - from + 540) % 360) - 180;

const BINS = 36;
/** The hue most of the picture has. Strong colours count more than dull ones. */
export function mainHue(px: Uint8ClampedArray): number {
  const bins = new Float64Array(BINS);
  for (let i = 0; i < px.length; i += 4) {
    if (px[i + 3]! < 128) continue;
    const [h, s, l] = toHsl(px[i]!, px[i + 1]!, px[i + 2]!);
    bins[Math.floor(h / (360 / BINS)) % BINS]! += s * (1 - Math.abs(2 * l - 1));
  }
  const near = (i: number): number => bins[(i + BINS - 1) % BINS]! + 2 * bins[i]! + bins[(i + 1) % BINS]!;
  let best = 0;
  for (let i = 1; i < BINS; i++) if (near(i) > near(best)) best = i;
  // A fish of two strong colours: the middle of both, so neither runs away from the new one.
  const top = (best + 0.5) * (360 / BINS);
  let sum = 0;
  let all = 0;
  bins.forEach((v, i) => {
    const off = turn(top, (i + 0.5) * (360 / BINS));
    if (Math.abs(off) > WIDE) return;
    sum += off * v;
    all += v;
  });
  return (top + (all ? sum / all : 0) + 360) % 360;
}

/** Hues up to this far from the main one move closer to it, by this much. Those beyond, like eyes and stripes, stay far. */
const WIDE = 90;
const CLOSER = 0.38;
const gather = (off: number): number => {
  const far = Math.abs(off);
  return Math.sign(off) * (far <= WIDE ? far * CLOSER : 180 - ((180 - far) * (180 - WIDE * CLOSER)) / (180 - WIDE));
};

/** A colour this pale asks for a silver fish. */
const PALE = 0.88;
/** Hues this near the main one belong to the body. */
const BODY = 32;
/** A colour darker than this makes the fish darker too, down to its own depth. The lighter ones only turn the hue. */
const DEEP = 0.55;
/** A darker fish is richer too: pale fins would look lavender in a deep blue. */
const RICH = 3;
/** Changes the pixels in place: this is a picture of our own, made for that. */
export function recolor(px: Uint8ClampedArray, color: string): void {
  const n = parseInt(color.slice(1), 16);
  const [to, , light] = toHsl(n >> 16, (n >> 8) & 255, n & 255);
  const main = mainHue(px);
  const depth = Math.min(1, light / DEEP);
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    let [h, s, l] = toHsl(px[i]!, px[i + 1]!, px[i + 2]!);
    if (light > PALE) {
      // Silver: only the body loses its colour, and gains some light.
      const body = Math.max(0, Math.min(1, 2 - Math.abs(turn(main, h)) / BODY));
      s *= 1 - 0.85 * body;
      l += (1 - l) * l * 0.7 * body;
    } else {
      h = (to + gather(turn(main, h)) * depth + 360) % 360;
      s = Math.min(1, s + (1 - s) * s * RICH * (1 - depth));
      l *= depth;
    }
    px[i] = channel(h, s, l, 0);
    px[i + 1] = channel(h, s, l, 8);
    px[i + 2] = channel(h, s, l, 4);
  }
}
