/** What a giant does when you have won: it shakes itself awake, bows to you, swims off and turns into light, and the light comes to you. */
import * as THREE from 'three';
import { sound } from '../audio/sound';
import { pose, type Fish } from '../engine/fish';
import { keepOut, setLamp, type World } from '../play/world';

const GOLD = '#ffc85a';
const PALE = '#fff0b0';
/** Seconds: shaking and bowing, swimming off, and turning into light. */
const SHAKES = 0.9;
const BOWS = 2.3;
const FADES = 3.3;
const ENDS = 6;
/** Slow enough that you see all of it. */
const PACE = 2.2;
/** It looks this far ahead for open water, along these slopes. */
const AHEAD = 14;
const SLOPES = [0, 0.35, -0.35, 0.8, -0.8] as const;
const CLEAR = 1.6;
const SPARKS = 90;
const CALM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export interface Farewell {
  readonly solid: boolean;
  /** True once it is gone. */
  step(dt: number, t: number): boolean;
}

/** `long`: how far its head is before its middle. The middle of one that comes out of a hole is still in the rock, so its head shows the way. */
export function makeFarewell(w: World, f: Fish, long = 0): Farewell {
  const { place, you } = w;
  const q = f.root.position;
  const p = you.root.position;
  const spot = new THREE.Vector3();
  let time = 0;
  let owed = 0;
  let course: { readonly x: number; readonly y: number; readonly open: boolean } | undefined;
  f.stun = 0;
  f.root.visible = true;
  f.mark.value.set(GOLD);
  f.lamp?.color.set(GOLD);

  /** The way with the most open water. Away from you and level, if that is as good. */
  function choose(): NonNullable<typeof course> {
    const from = Math.sign(q.x - p.x) || 1;
    let best = { x: from, y: 0, open: false };
    let most = -1;
    for (const x of [from, -from]) for (const slope of SLOPES) {
      const [ux, uy] = [x / Math.hypot(1, slope), slope / Math.hypot(1, slope)];
      const ahead = (far: number): boolean => q.y + uy * far < w.level.surface - 3 && place.field.solid(q.x + ux * (long + far + 1), q.y + uy * (far + 1)) > CLEAR;
      let far = 0;
      while (far < AHEAD && ahead(far)) far++;
      if (far <= most) continue;
      most = far;
      best = { x: ux, y: uy, open: long > 0 || far >= AHEAD / 2 };
    }
    return best;
  }
  /** Light leaves its body where it ends now, and is drawn to you. */
  function shed(dt: number, gone: number): void {
    for (owed += dt * SPARKS; owed > 1; owed--) {
      spot.set(gone * 5 - 2.5 + Math.random() * 0.3, (Math.random() - 0.5) * 1.1, 0.2);
      f.inner.localToWorld(spot);
      const [dx, dy] = [p.x - spot.x, p.y - spot.y];
      const pull = 1.5 + Math.random() * 0.6;
      place.spark(spot.x, spot.y, 0.4, dx * pull + (Math.random() - 0.5) * 5, dy * pull + (Math.random() - 0.5) * 5, Math.random() < 0.6 ? GOLD : PALE, 0.16 + Math.random() * 0.2, 1.1 + Math.random() * 0.7);
    }
  }

  return {
    get solid() {
      return time < FADES;
    },
    step(dt, t) {
      const before = time;
      const passed = (at: number): boolean => before < at && time >= at;
      time += dt;
      const bow = Math.sin(THREE.MathUtils.clamp((time - SHAKES) / (BOWS - SHAKES), 0, 1) * Math.PI);
      const shake = time < SHAKES && !CALM ? Math.sin(t * 26) * 0.22 * (1 - time / SHAKES) : 0;
      if (time < BOWS) {
        f.dir = Math.sign(p.x - q.x) || f.dir;
        f.v.multiplyScalar(Math.max(0, 1 - dt * 2));
        f.base += (3.2 - f.base) * Math.min(1, dt * 3);
      } else {
        course ??= choose();
        f.dir = Math.sign(course.x);
        const speed = PACE * THREE.MathUtils.smoothstep(time, BOWS, BOWS + 1.2);
        f.v.set(course.x * speed, course.y * speed + Math.sin((time - BOWS) * 1.5) * 0.6);
      }
      q.x += f.v.x * dt;
      q.y += f.v.y * dt;
      // One that comes out of a hole is still in the rock. On an open course its long body needs no more pushing.
      if (!course?.open) keepOut(w, f, true);
      pose(f, dt);
      f.root.rotation.x = shake;
      f.root.rotation.z = -0.38 * bow;
      if (passed(0.05) || passed(SHAKES)) place.ring(q.x, q.y, GOLD, 9);
      if (passed(SHAKES)) sound.play('growl', { pitch: 1.5, gain: 0.6 });
      if (passed(BOWS)) sound.play('dive', { pitch: 0.7 });
      const gone = THREE.MathUtils.clamp((time - FADES) / (ENDS - FADES), 0, 1);
      if (passed(FADES)) {
        sound.play('lantern', { pitch: 0.6 });
        for (const m of f.inner.children) m.castShadow = false;
        // The inside of its mouth is shut in, and would be all that is left.
        const mouth = f.inner.children[2];
        if (mouth) mouth.visible = false;
      }
      f.fade.value = gone;
      if (gone > 0) shed(dt, gone);
      if (f.lamp) setLamp(f.lamp, 3 * (1 - gone), 4.6 * (1 - gone));
      if (time < ENDS) return false;
      f.root.visible = false;
      // The last of its light has reached you.
      you.flash = 0.6;
      place.ring(p.x, p.y, GOLD, 6);
      sound.play('pearl', { pitch: 0.8 });
      return true;
    },
  };
}
