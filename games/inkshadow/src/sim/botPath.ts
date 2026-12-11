import { px, TILE } from './constants';
import { buildNav, findPath, nodeNear, type Edge, type Nav } from './nav';
import { centerX } from './physics';
import type { World } from './state';

/** Where the bot is headed next: a room to pass through, or a thing to use. */
export interface BotGoal {
  readonly room: number;
  readonly node: number;
  readonly thing: number | null;
  readonly boss: boolean;
}

/** Held keys for moving along a nav route. */
export interface MoveKeys {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
}

/** Follows nav routes: replans when the map changes, the body strays, or an edge takes too long. */
export class Walker {
  private nav: Nav | null = null;
  private navVersion = -1;
  private path: Edge[] = [];
  private at = 0;
  private edgeTime = 0;
  private goalNode = -1;
  private jumpedTwice = false;
  private lastJump = false;
  stuckTime = 0;
  replans = 0;

  navOf(w: World): Nav {
    if (!this.nav || this.navVersion !== w.tilesVersion) {
      this.nav = buildNav(w.grid.w, w.grid.h, w.grid.tiles);
      this.navVersion = w.tilesVersion;
      this.path = [];
    }
    return this.nav;
  }

  feetNode(w: World): number {
    const b = w.flint.body;
    return nodeNear(this.navOf(w), Math.floor(centerX(b) / TILE), Math.floor((b.y + b.h - 1) / TILE));
  }

  /** Keys to move one step toward `goal`; null when there (or unreachable). */
  step(w: World, goal: number, dt: number): MoveKeys | null {
    const nav = this.navOf(w);
    const here = this.feetNode(w);
    const f = w.flint;
    const settled = f.body.onGround || f.onLadder;
    if (here === goal && settled) return null;
    this.edgeTime += dt;
    if (goal !== this.goalNode || this.path.length === 0 || this.at >= this.path.length || this.edgeTime > 3) this.replan(nav, here, goal);
    let e = this.path[this.at];
    if (!e) {
      this.stuckTime += dt;
      return { left: false, right: false, up: false, down: false, jump: false };
    }
    if (here === e.to && settled) {
      this.at += 1;
      this.edgeTime = 0;
      this.jumpedTwice = false;
      e = this.path[this.at];
      if (!e) return null;
    } else if (settled && here >= 0 && !this.onRoute(here) && this.edgeTime > 0.25) {
      this.replan(nav, here, goal);
      e = this.path[this.at];
      if (!e) return null;
    }
    return this.keysFor(w, nav, e);
  }

  private onRoute(node: number): boolean {
    const e = this.path[this.at];
    const from = this.at > 0 ? this.path[this.at - 1]!.to : -2;
    return node === from || node === e?.to || this.at === 0;
  }

  private replan(nav: Nav, here: number, goal: number): void {
    this.goalNode = goal;
    this.path = (here >= 0 && findPath(nav, here, goal)) || [];
    this.at = 0;
    this.edgeTime = 0;
    this.replans += 1;
  }

  private keysFor(w: World, nav: Nav, e: Edge): MoveKeys {
    const f = w.flint;
    const b = f.body;
    const tx = (e.to % nav.w) + 0.5;
    const ty = Math.floor(e.to / nav.w);
    const dx = tx * TILE - centerX(b);
    const keys: MoveKeys = { left: dx < -2, right: dx > 2, up: false, down: false, jump: false };
    const feetY = Math.floor((b.y + b.h - 1) / TILE);
    if (e.kind === 'climb') {
      keys.left = keys.right = false;
      keys.up = ty < feetY || (ty === feetY && f.onLadder);
      keys.down = ty > feetY;
      if (!f.onLadder && Math.abs(dx) > 3) {
        keys.left = dx < 0;
        keys.right = dx > 0;
        keys.up = keys.down = false;
      }
    } else if (e.kind === 'drop') {
      // Centre over the platform first: dropping from its very edge doesn't take.
      const centred = Math.abs(dx) < px(5);
      keys.down = centred;
      keys.jump = centred && b.onGround && !this.lastJump;
      if (centred) keys.left = keys.right = false;
    } else if (e.kind === 'jump' || e.kind === 'jump2') {
      const goingUp = ty < feetY;
      if (b.onGround && !this.lastJump) keys.jump = true;
      else if (!b.onGround) {
        keys.jump = b.vy < 0 || !goingUp;
        if (e.kind === 'jump2' && !this.jumpedTwice && b.vy > -40) {
          keys.jump = !this.lastJump;
          if (keys.jump) this.jumpedTwice = true;
        }
      }
    } else if (f.onLadder) {
      keys.up = false;
    }
    this.lastJump = keys.jump;
    return keys;
  }
}

/** A standing spot in a room: the floor node nearest its middle. */
export function roomNode(w: World, nav: Nav, room: number): number {
  const r = w.layout.rooms[room]!;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h - 2;
  let best = -1;
  let bestD = Infinity;
  for (let y = r.y + 1; y < r.y + r.h - 1; y++) {
    for (let x = r.x + 1; x < r.x + r.w - 1; x++) {
      const id = y * nav.w + x;
      if (!nav.edges.has(id)) continue;
      const d = Math.abs(x - cx) + Math.abs(y - cy) * 2;
      if (d < bestD) {
        best = id;
        bestD = d;
      }
    }
  }
  return best;
}

/** The order the bot visits rooms: down the main path, taking side branches as it meets them. */
export function plannedRooms(w: World, takeBranch: (room: number) => boolean): number[] {
  const rooms = w.layout.rooms;
  const out: number[] = [];
  const visit = (id: number): void => {
    out.push(id);
    for (const child of rooms.filter((r) => r.parent === id && !r.main)) {
      if (!takeBranch(child.id)) continue;
      visit(child.id);
      out.push(id);
    }
  };
  for (const id of w.layout.path) visit(id);
  return out;
}

export function thingNode(w: World, nav: Nav, thingId: number): number {
  const t = w.things.find((x) => x.id === thingId);
  return t ? nodeNear(nav, Math.floor(t.x / TILE), Math.floor((t.y - 1) / TILE)) : -1;
}
