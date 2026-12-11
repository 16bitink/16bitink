import { px, SHADOW_RARITY, STEP, TELL, TILE } from './constants';
import { plannedRooms, roomNode, thingNode, Walker, type BotGoal, type MoveKeys } from './botPath';
import { WANDS } from './items';
import { centerX, centerY, tileAt } from './physics';
import { isSolidTile } from './rooms/legend';
import type { Profile, SlotSpell } from './profile';
import { Rng } from './rng';
import { poolChance, poolInReach } from './shadows';
import { manaCost } from './spells';
import { shotToRollFrom } from './botReads';
import { tellKnown } from './tells';
import { NO_INPUT, type Foe, type Input, type World } from './state';

export type BotSkill = 'beginner' | 'typical';

interface Skill {
  readonly reaction: number;
  readonly roll: number;
  /** Chance a spell is used when it fits, per second. */
  readonly spellRate: number;
  readonly allBranches: boolean;
  /** Seconds the bot dawdles in each new room (reading, looking around). */
  readonly dawdle: number;
}

const SKILLS: Readonly<Record<BotSkill, Skill>> = {
  beginner: { reaction: 0.35, roll: 0.4, spellRate: 0.5, allBranches: false, dawdle: 3 },
  typical: { reaction: 0.2, roll: 0.75, spellRate: 4, allBranches: true, dawdle: 1 },
};

/** The slots a bot prepares at the door: every known spell, best first. */
export function botPrepare(p: Profile): (SlotSpell | null)[] {
  const order: SlotSpell[] = ['spark', 'shove', 'glow', 'ward'];
  const known = order.filter((s) => p.spellsKnown.includes(s));
  return [0, 1, 2, 3].map((i) => known[i] ?? null);
}

export interface Bot {
  think(w: World): Input;
}

export function createBot(skill: BotSkill, seed: number): Bot {
  return new BotPlayer(SKILLS[skill], new Rng(seed));
}

class BotPlayer implements Bot {
  private readonly walker = new Walker();
  private goals: BotGoal[] | null = null;
  private goalTime = 0;
  private readonly decided = new Map<string, boolean>();
  private readonly held = new Set<string>();
  private trail: { x: number; y: number }[] = [];
  private dawdle = 0;
  private lastRoom = -1;
  private stallFoe = -1;
  private stallHp = 0;
  private replanT = 0;
  private idleT = 0;
  /** Seconds of walking straight at the foe (and hopping) when the path finder has given up. */
  private force = 0;
  private idleX = 0;
  private idleY = 0;
  private idleHp = 0;
  private stallT = 0;
  private stuckT = 0;
  private clock = 0;
  private readonly ignored = new Map<number, number>();

  constructor(private readonly s: Skill, private readonly rng: Rng) {}

  think(w: World): Input {
    const out = this.decide(w);
    for (const k of ['call', 'jump', 'roll', 'potion', 'scroll', 's0', 's1', 's2', 's3']) {
      const on = k.startsWith('s') && k.length === 2 ? out.spells[Number(k[1])] : (out as unknown as Record<string, boolean>)[k];
      if (on) this.held.add(k);
      else this.held.delete(k);
    }
    return out;
  }

  /** A key press: true only if it wasn't held last step. */
  private tap(k: string): boolean {
    return !this.held.has(k);
  }

  private decide(w: World): Input {
    this.clock += STEP;
    if (w.circle) return this.circle(w);
    if (w.compare) return this.compare(w);
    if (w.flint.study > 0 || w.dying > 0) return NO_INPUT;
    this.goals ??= this.plan(w);
    this.watchdog(w);
    const spells: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    const base = { ...NO_INPUT, spells };
    const dodge = this.dodge(w);
    if (dodge) return { ...base, ...dodge };
    if (w.flint.hp < w.flint.maxHp * 0.35 && w.flint.potions > 0 && this.tap('potion')) return { ...base, potion: true };
    const foe = this.enemy(w);
    if (foe && !w.flint.onLadder && !(foe.species === 'bat' && foe.state === 'idle' && this.goals?.[0]?.room !== w.room && w.locked?.room !== foe.room)) return this.fight(w, foe, base);
    const pool = this.poolWorthIt(w);
    if (pool) return pool;
    return this.explore(w, base);
  }

  /** Standing still for 15 s while chasing a foe it cannot reach: ignore every foe outside a locked room for a while. */
  private watchdog(w: World): void {
    const b = w.flint.body;
    const moved = Math.abs(b.x - this.idleX) > TILE || Math.abs(b.y - this.idleY) > TILE || w.flint.hp < this.idleHp;
    this.idleHp = w.flint.hp;
    if (moved) {
      this.idleX = b.x;
      this.idleY = b.y;
      this.idleT = 0;
      return;
    }
    this.idleT += STEP;
    if (this.idleT < 15) return;
    this.idleT = 0;
    this.force = 6;
    for (const f of w.foes) if (f.hp > 0 && !f.ally && w.locked?.room !== f.room) this.ignored.set(f.id, this.clock + 20);
  }

  private plan(w: World): BotGoal[] {
    const p = w.profile;
    const nav = this.walker.navOf(w);
    const take = (room: number): boolean => {
      if (this.s.allBranches) return true;
      const sub = w.layout.rooms.filter((r) => r.id === room || r.parent === room).map((r) => r.kind);
      return (sub.includes('tea') && !p.prisoners.moss.met) || (sub.includes('inscription') && p.spellsKnown.includes('glow')) || (sub.includes('treasure') && this.rng.chance(0.4));
    };
    const goals: BotGoal[] = [];
    for (const room of plannedRooms(w, take)) {
      for (const t of w.things.filter((x) => x.room === room && x.kind !== 'secret' && x.kind !== 'pool')) {
        goals.push({ room, node: thingNode(w, nav, t.id), thing: t.id, boss: false });
      }
      const kind = w.layout.rooms[room]!.kind;
      goals.push({ room, node: roomNode(w, nav, room), thing: null, boss: kind === 'boss' });
      if (kind === 'pool') goals.push({ room, node: thingNode(w, nav, w.things.find((t) => t.kind === 'pool')!.id), thing: null, boss: false });
    }
    return goals.filter((g) => g.node >= 0);
  }

  private explore(w: World, base: Input): Input {
    const goal = this.goals?.[0];
    if (!goal) {
      // Every goal was used up or given up on: look again rather than stand still for the rest of the loop.
      this.replanT += STEP;
      if (this.replanT > 4) {
        this.replanT = 0;
        this.goals = this.plan(w);
      }
      return base;
    }
    if (w.room !== this.lastRoom) {
      this.lastRoom = w.room;
      this.dawdle = this.s.dawdle;
    }
    if (this.dawdle > 0) {
      this.dawdle -= STEP;
      return base;
    }
    const glow = this.glowFirst(w, base);
    if (glow) return glow;
    this.goalTime += STEP;
    const keys = this.walker.step(w, goal.node, STEP);
    if (!keys || this.goalTime > 25) return this.arrive(w, goal, base);
    return { ...base, ...keys };
  }

  /** At a goal: use the thing there (E), then move on. */
  private arrive(w: World, goal: BotGoal, base: Input): Input {
    if (goal.thing !== null && this.goalTime <= 25) {
      const t = w.things.find((x) => x.id === goal.thing);
      const wantsUse = t && this.wants(w, t.kind) && !(t.kind === 'circle' && t.used);
      if (wantsUse && t.kind === 'inscription' && w.glow <= 0) return this.castByName(w, 'glow', base) ?? this.next(base);
      if (wantsUse && this.tap('call') && !this.decided.has(`use${t.id}`)) {
        this.decided.set(`use${t.id}`, true);
        return { ...base, call: true };
      }
    }
    return this.next(base);
  }

  private next(base: Input): Input {
    this.goals?.shift();
    this.goalTime = 0;
    return base;
  }

  private wants(w: World, kind: string): boolean {
    const p = w.profile;
    if (kind === 'moss') return true;
    if (kind === 'inscription') return p.spellsKnown.includes('glow') && !p.spellsKnown.includes('call');
    if (kind === 'desk') return w.flint.potions < 2 || (w.flint.scroll?.def === 'ward' && !p.spellsKnown.includes('ward'));
    return kind === 'chest' || kind === 'circle';
  }

  private glowFirst(w: World, base: Input): Input | null {
    const r = w.layout.rooms[w.room];
    if (!r || w.glow > 0 || !(r.dark || r.kind === 'inscription')) return null;
    return this.rng.next() < this.s.spellRate * STEP * 2 ? this.castByName(w, 'glow', base) : null;
  }

  private castByName(w: World, spell: SlotSpell, base: Input): Input | null {
    const slot = w.profile.prepared.indexOf(spell);
    if (slot < 0 || w.flint.spellCd[slot]! > 0 || w.flint.cast || w.flint.mana < manaCost(w.profile, spell) || !this.tap(`s${slot}`)) return null;
    const spells: [boolean, boolean, boolean, boolean] = [false, false, false, false];
    spells[slot] = true;
    return { ...base, spells };
  }

  /** The nearest awake foe worth fighting (same room or close). */
  private enemy(w: World): Foe | null {
    const b = w.flint.body;
    let best: Foe | null = null;
    let bestD = Infinity;
    for (const f of w.foes) {
      if (f.hp <= 0 || f.ally || (!f.awake && f.room !== w.room)) continue;
      if ((this.ignored.get(f.id) ?? 0) > this.clock && w.locked?.room !== f.room) continue;
      const ady = Math.abs(centerY(f.body) - centerY(b));
      const d = Math.abs(centerX(f.body) - centerX(b)) + ady * 1.5;
      const mustClear = w.locked?.room === f.room;
      const inReach = (ady < px(40) && d < px(260)) || d < px(90) || (f.boss && d < px(400));
      if ((mustClear || inReach) && d < bestD && (f.room === w.room || d < px(160))) {
        best = f;
        bestD = d;
      }
    }
    return best;
  }

  private fight(w: World, foe: Foe, base: Input): Input {
    const f = w.flint;
    const stalled = this.stall(foe);
    if (foe.species !== 'bat' && stalled) return { ...base, right: centerX(foe.body) < centerX(f.body), left: centerX(foe.body) >= centerX(f.body) };
    const dx = centerX(foe.body) - centerX(f.body);
    const dy = centerY(foe.body) - centerY(f.body);
    const wand = WANDS[f.wand.def] ?? WANDS.bolt!;
    const want = wand.melee ? px(22) : wand.pellets > 1 ? px(60) : foe.boss ? px(150) : px(110);
    const aligned = Math.abs(dy) < foe.body.h / 2 + px(10) && this.clearShot(w, foe);
    const facing = Math.sign(dx) === f.facing;
    const move: MoveKeys = { left: false, right: false, up: false, down: false, jump: false };
    if (foe.species === 'bat' && !aligned) {
      move.right = dx > px(8);
      move.left = dx < -px(8);
    } else if (!aligned && this.force > 0) {
      this.force -= STEP;
      move.right = dx > 0;
      move.left = dx < 0;
      move.jump = Math.floor(this.clock * 1.5) % 2 === 0 && this.tap('jump');
    } else if (!aligned) {
      const keys = this.walker.step(w, this.walker.feetNode(w) === -1 ? -1 : this.nodeOf(w, foe), STEP);
      if (keys) Object.assign(move, keys);
    } else if (Math.abs(dx) > want + px(20)) {
      move.right = dx > 0;
      move.left = dx < 0;
    } else if (foe.boss && Math.abs(dx) < px(70) && f.rollCd <= 0 && this.tap('roll') && this.rng.chance(this.s.roll * STEP * 6)) {
      return { ...base, roll: true, right: dx > 0, left: dx < 0 };
    } else if (!facing) {
      move.right = dx > 0;
      move.left = dx < 0;
    }
    const spell = aligned && facing ? this.combatSpell(w, foe, Math.abs(dx), base) : null;
    if (spell) return { ...spell, ...move };
    return { ...base, ...move, wand: aligned && (facing || Math.abs(dx) < px(30)) && Math.abs(dx) < wand.range + px(20) };
  }

  /** Four seconds without hurting a foe: back off for a moment, so it follows somewhere better. */
  private stall(foe: Foe): boolean {
    if (foe.id !== this.stallFoe || foe.hp < this.stallHp - 0.01) {
      this.stallFoe = foe.id;
      this.stallHp = foe.hp;
      this.stallT = 0;
      this.stuckT = 0;
    }
    this.stallT += STEP;
    this.stuckT += STEP;
    if (this.stuckT > 8) {
      this.ignored.set(foe.id, this.clock + 8);
      this.stuckT = 0;
    }
    if (this.stallT > 5.5) this.stallT = 0;
    return this.stallT > 4;
  }

  /** No wall between Flint's wand and the foe. */
  private clearShot(w: World, foe: Foe): boolean {
    const b = w.flint.body;
    const y = Math.floor((centerY(b) - px(3)) / TILE);
    const x0 = Math.floor(centerX(b) / TILE);
    const x1 = Math.floor(centerX(foe.body) / TILE);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) if (isSolidTile(tileAt(w.grid, x, y))) return false;
    return true;
  }

  private nodeOf(w: World, foe: Foe): number {
    const nav = this.walker.navOf(w);
    const tx = Math.floor(centerX(foe.body) / TILE);
    const ty = Math.floor((foe.body.y + foe.body.h - 1) / TILE);
    for (let r = 0; r < 4; r++) {
      for (const dx of [0, -1, 1]) for (const id of [(ty - r) * nav.w + tx + dx, (ty + r) * nav.w + tx + dx]) if (nav.edges.has(id)) return id;
    }
    return -1;
  }

  private combatSpell(w: World, foe: Foe, dist: number, base: Input): Input | null {
    if (this.rng.next() > this.s.spellRate * STEP * 3) return null;
    if (dist < px(44) && (foe.shield || this.rng.chance(0.5))) return this.castByName(w, 'shove', base);
    if (this.windupNear(w) && !w.flint.ward) return this.castByName(w, 'ward', base) ?? this.castByName(w, 'spark', base);
    return dist < px(240) ? this.castByName(w, 'spark', base) : null;
  }

  private windupNear(w: World): Foe | null {
    const b = w.flint.body;
    return w.foes.find((f) => f.hp > 0 && !f.ally && f.state === 'windup' && Math.abs(centerX(f.body) - centerX(b)) < (f.boss ? px(170) : px(80))) ?? null;
  }

  /** Rolls at the last moment of a wind-up, if the bot noticed it in time and chose to. */
  private dodge(w: World): Partial<Input> | null {
    const f = w.flint;
    if (f.rollCd > 0 || f.roll > 0 || f.onLadder) return null;
    const b = f.body;
    const crate = this.shotDodge(w);
    if (crate) return crate;
    for (const foe of w.foes) {
      if (foe.hp <= 0 || foe.ally) continue;
      const dx = centerX(foe.body) - centerX(b);
      const near = Math.abs(dx) < (foe.boss ? px(190) : foe.species === 'newt' ? px(220) : px(90)) && Math.abs(centerY(foe.body) - centerY(b)) < px(70);
      const charging = foe.boss && foe.state === 'act' && foe.move === 'charge' && Math.abs(dx) < px(70) && Math.sign(-dx) === foe.facing;
      // A known charge is waited out: the roll is saved for the moment he arrives, not spent at the wind-up.
      const holdRoll = foe.boss && foe.move === 'charge' && tellKnown(w.profile, 'charge');
      const windingUp = foe.state === 'windup' && near && foe.t <= 0.14 && !holdRoll;
      if (!charging && !windingUp) continue;
      const key = `${foe.id}:${foe.move}:${Math.floor(w.time * 2)}`;
      if (!this.decided.has(key)) {
        const read = foe.boss && tellKnown(w.profile, foe.move);
        const p = read ? Math.min(TELL.dodgeCap, this.s.roll + TELL.dodgeGain) : this.s.roll;
        this.decided.set(key, (read || this.noticed(foe)) && this.rng.chance(p));
      }
      if (!this.decided.get(key) || !this.tap('roll')) continue;
      const through = charging || foe.move === 'charge';
      const right = through ? dx > 0 : dx < 0;
      return { roll: true, right, left: !right };
    }
    return null;
  }

  /** A known stomp or key throw: roll out of the thing in the air (the decision is made once per shot). */
  private shotDodge(w: World): Partial<Input> | null {
    const hit = shotToRollFrom(w);
    if (!hit) return null;
    const key = `${hit.what}${hit.shot.id}`;
    if (!this.decided.has(key)) this.decided.set(key, this.rng.chance(Math.min(TELL.dodgeCap, this.s.roll + TELL.dodgeGain)));
    if (!this.decided.get(key) || !this.tap('roll')) return null;
    const right = hit.shot.x < centerX(w.flint.body);
    return { roll: true, right, left: !right };
  }

  /** A wind-up shorter than the bot's reaction is seen too late. */
  private noticed(foe: Foe): boolean {
    const windup = foe.boss ? 0.6 : 0.4;
    return this.s.reaction < windup || this.rng.chance(0.3);
  }

  private poolWorthIt(w: World): Input | null {
    if (!w.profile.spellsKnown.includes('call') || w.flint.cast) return null;
    const cost = manaCost(w.profile, 'call');
    if (w.flint.mana < cost) return null;
    const here = poolInReach(w);
    if (here && poolChance(w, here) > 30) return this.tap('call') ? { ...NO_INPUT, call: true } : NO_INPUT;
    const b = w.flint.body;
    const near = w.pools.find((p) => !p.tried && p.t > 1 && poolChance(w, p) > 30 && Math.abs(p.x - centerX(b)) < px(200) && Math.abs(p.y - (b.y + b.h)) < px(20));
    if (!near) return null;
    return { ...NO_INPUT, right: near.x > centerX(b), left: near.x < centerX(b) };
  }

  private compare(w: World): Input {
    const c = w.compare!;
    const old = w.ally?.info;
    const score = (i: { power: number; rarity: number; level: number }): number => i.power * (SHADOW_RARITY.stats[i.rarity] ?? 1) * (1 + 0.12 * (i.level - 1));
    const takeNew = !old || score(c.info) >= score(old);
    const key = takeNew ? 'call' : 'roll';
    return this.tap(key) ? { ...NO_INPUT, [key]: true } : NO_INPUT;
  }

  /** The practice circle: chase the ring with the bead, seen `reaction` seconds late. */
  private circle(w: World): Input {
    const c = w.circle!;
    this.trail.push({ x: c.ringX, y: c.ringY });
    const lag = Math.round(this.s.reaction / STEP);
    const aim = this.trail[Math.max(0, this.trail.length - 1 - lag)]!;
    if (this.trail.length > 120) this.trail = this.trail.slice(-60);
    const dx = aim.x - c.beadX;
    const dy = aim.y - c.beadY;
    return { ...NO_INPUT, right: dx > 2, left: dx < -2, down: dy > 2, up: dy < -2 };
  }
}
