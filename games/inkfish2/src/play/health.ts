/** Health over a predator or a boss, once it has been hurt: a bar that empties, and a pale part that shows what the last bite took. */
import * as THREE from 'three';
import type { Fish } from '../engine/fish';
import { el } from '../ui/dom';

/** `left`: 1 unhurt, 0 beaten. */
export interface Hurt { readonly fish: Fish; readonly left: number }
export interface HealthBars { /** Once the camera has moved. */ pin(camera: THREE.Camera, all: readonly Hurt[]): void }
/** The pale part waits a moment, then follows. */
const WAITS = 450;
/** So far over its middle, for a fish of size 1. */
const OVER = 1.15;
export const healthColor = (left: number): string => (left > 0.6 ? '#6dff8a' : left > 0.3 ? '#ffc85a' : '#ff5a4a');

export function makeHealthBars(ui: HTMLElement): HealthBars {
  const bars = new Map<Fish, { readonly root: HTMLElement; readonly now: HTMLElement; readonly was: HTMLElement; left: number }>();
  const v = new THREE.Vector3();
  function barOf(fish: Fish) {
    const had = bars.get(fish);
    if (had) return had;
    const [root, was, now] = [el('div', 'health'), el('i', 'was'), el('i')];
    root.setAttribute('role', 'meter');
    root.setAttribute('aria-label', 'Health');
    root.append(was, now);
    ui.prepend(root);
    const bar = { root, now, was, left: 1 };
    bars.set(fish, bar);
    return bar;
  }
  return {
    pin(camera, all) {
      for (const [fish, { root }] of bars) if (!all.some((h) => h.fish === fish)) root.hidden = true;
      for (const { fish, left } of all) {
        if (left >= 1 && !bars.has(fish)) continue;
        const bar = barOf(fish);
        const p = fish.root.position;
        v.set(p.x, p.y + fish.shown * OVER + 0.3, p.z).project(camera);
        bar.root.hidden = left >= 1 || left <= 0 || !fish.root.visible || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1;
        bar.root.style.transform = `translate(${((v.x + 1) / 2) * window.innerWidth}px, ${((1 - v.y) / 2) * window.innerHeight}px) translate(-50%, -100%)`;
        if (left === bar.left) continue;
        bar.left = left;
        bar.now.style.cssText = `width:${left * 100}%;background:${healthColor(left)}`;
        bar.was.style.cssText = `width:${left * 100}%;transition-delay:${WAITS}ms`;
        bar.root.setAttribute('aria-valuenow', String(Math.round(left * 100)));
      }
    },
  };
}
