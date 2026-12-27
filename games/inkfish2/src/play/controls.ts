import { safeAreaIn } from '@16bitink/game-sdk';
import * as THREE from 'three';
import type { Stage } from '../engine/stage';
import { trackFingers } from '../logic/fingers';
import type { Vec } from '../logic/joystick';
import { steers, trackKeys, trackMouse } from '../logic/keys';

export interface Controls {
  /** Turns the hand on the mouse or the screen into a wish: which way to swim, and how fast. */
  read(wish: THREE.Vector2, from: { readonly x: number; readonly y: number }, speed: number): void;
  /** Where the stick's knob is, from its middle. Undefined while no thumb is on it. */
  knob(): Vec | undefined;
  /** Points at a place in the sea, as a mouse there would. */
  pointAt(x: number, y: number): void;
  /** Forgets the fingers and the keys, for when the window goes away with one still down. */
  release(): void;
  dispose(): void;
}
export interface ControlEvents {
  /** The player took hold for the first time, or again. `touch` tells a finger from a mouse. */
  steer(touch: boolean): void;
  click(): void;
}

/**
 * Keyboard: arrows or W A S D swim, and the fish stops when you let go.
 * Mouse: the fish follows the pointer and a click dashes. Fingers, as in the first InkFish: the
 * thumbstick at the bottom left steers; a finger elsewhere points the way; let go and the fish stops.
 */
export function makeControls(stage: Stage, on: ControlEvents): Controls {
  const canvas = stage.renderer.domElement;
  const fingers = trackFingers();
  const mouse = new THREE.Vector2();
  /** The last hand was a mouse: it steers by hovering. */
  let hover = false;
  const keys = trackKeys();
  /** The last hand was on the keyboard. A mouse that is only bumped does not take over. */
  let typing = false;
  const bumps = trackMouse();

  // The stick keeps clear of a notch and the home bar, so its corner lies further in (style.css does the same).
  let edge = safeAreaIn(canvas);
  const measure = (): void => void (edge = safeAreaIn(canvas));
  window.addEventListener('resize', measure);
  const tall = (): number => canvas.clientHeight - edge.bottom;
  const wide = (): number => canvas.clientWidth - edge.left - edge.right;

  const down = (e: PointerEvent): void => {
    hover = e.pointerType === 'mouse';
    typing = false;
    on.steer(!hover);
    if (!hover) return fingers.down(e.pointerId, Math.max(0, e.clientX - edge.left), Math.min(tall(), e.clientY));
    mouse.set(e.clientX, e.clientY);
    on.click();
  };
  const move = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') return fingers.move(e.pointerId, e.clientX - edge.left, e.clientY);
    if (typing && keys.way()) return bumps.rest();
    if (typing && !bumps.moved(e.clientX, e.clientY, e.timeStamp)) return;
    typing = false;
    hover = true;
    mouse.set(e.clientX, e.clientY);
    on.steer(false);
  };
  const press = (e: KeyboardEvent): void => {
    if (!steers(e.code) || e.ctrlKey || e.metaKey || e.altKey || (e.target instanceof Element && e.target.closest('input, textarea, .panel'))) return;
    // Or the page around the game scrolls.
    e.preventDefault();
    keys.down(e.code);
    bumps.rest();
    typing = true;
    on.steer(false);
  };
  const lift = (e: KeyboardEvent): void => {
    // On a Mac, a key let go while Cmd is down never says so.
    if (e.key === 'Meta') return keys.clear();
    keys.up(e.code);
  };
  const release = (): void => {
    fingers.clear();
    keys.clear();
  };
  const away = (): void => void (document.hidden && release());
  window.addEventListener('keydown', press);
  // Before anything on the page can keep it to itself.
  window.addEventListener('keyup', lift, true);
  // Keys let go in another window or in the right-click menu never say so either.
  window.addEventListener('blur', release);
  window.addEventListener('contextmenu', keys.clear);
  document.addEventListener('visibilitychange', away);
  const up = (e: PointerEvent): void => fingers.up(e.pointerId);
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  const aim = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const at = new THREE.Vector3();
  /** Swim towards a place on the screen, slower as you arrive. */
  function follow(p: Vec | undefined, wish: THREE.Vector2, from: Vec, speed: number): void {
    if (!p) return void wish.set(0, 0);
    ray.setFromCamera(aim.set((p.x / canvas.clientWidth) * 2 - 1, 1 - (p.y / canvas.clientHeight) * 2), stage.camera);
    if (!ray.ray.intersectPlane(flat, at)) return void wish.set(0, 0);
    wish.set(at.x - from.x, at.y - from.y);
    const far = wish.length();
    wish.normalize().multiplyScalar(Math.min(speed, far * 2.4));
  }

  const pointed = (): Vec | undefined => {
    const p = fingers.point(wide(), tall());
    return p && { x: p.x + edge.left, y: p.y };
  };
  return {
    read(wish, from, speed) {
      if (typing) {
        const way = keys.way();
        return void wish.set(way?.x ?? 0, way?.y ?? 0).multiplyScalar(speed);
      }
      const stick = hover ? undefined : fingers.stick(tall());
      // Up is up in the sea and down on the screen.
      if (stick) wish.set(stick.push.x, -stick.push.y).multiplyScalar(speed);
      else follow(hover ? mouse : pointed(), wish, from, speed);
    },
    knob: () => fingers.stick(tall())?.knob,
    pointAt(x, y) {
      const v = at.set(x, y, 0).project(stage.camera);
      hover = true;
      typing = false;
      mouse.set(((v.x + 1) / 2) * canvas.clientWidth, ((1 - v.y) / 2) * canvas.clientHeight);
      on.steer(false);
    },
    release,
    dispose() {
      window.removeEventListener('resize', measure);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', lift, true);
      window.removeEventListener('blur', release);
      window.removeEventListener('contextmenu', keys.clear);
      document.removeEventListener('visibilitychange', away);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
    },
  };
}
