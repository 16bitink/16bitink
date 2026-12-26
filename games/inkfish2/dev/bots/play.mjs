// Plays the levels named on the command line from start to win, as fast as the machine allows, and reports how it went.
// `pearls` as the first argument also collects every pearl under the water; leap.mjs takes the one in the air.
import { open } from './open.mjs';
const { page, close } = await open();
const args = process.argv.slice(2);
const wantPearls = args[0] === 'pearls';
for (const n of args.filter((a) => a !== 'pearls').map(Number)) {
  const r = await page.evaluate(([n, wantPearls]) => {
    const { stage } = inkfish2;
    stage.renderer.setAnimationLoop(null);
    inkfish2.play(n);
    document.querySelector('.intro .main').click();
    const s = inkfish2.screen(), w = s.world, L = w.level, f = w.place.field, g = L.goal, C = 0.5, { left, right, bottom } = L.world;
    const W = Math.ceil((right - left) / C), H = Math.ceil(((L.rise ? L.world.top : Math.min(L.surface - 0.5, L.world.top)) - bottom) / C), room = new Float32Array(W * H);
    const survey = () => { for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) room[j * W + i] = f.solid(left + i * C, bottom + j * C); }; survey();
    const cell = (x, y) => Math.max(0, Math.min(H - 1, Math.round((y - bottom) / C))) * W + Math.max(0, Math.min(W - 1, Math.round((x - left) / C)));
    // Distance to a target from everywhere, for this size; walked again when the target or the size changes.
    const flow = (tx, ty) => {
      const r = w.you.size * 0.7 * 0.8, d = new Int32Array(W * H).fill(-1), shut = w.doors.filter((c) => !c.broken && w.step + w.own.jaws + w.own.horn + w.own.ram < c.need), q = [cell(tx, ty)];
      d[q[0]] = 0;
      for (let h = 0; h < q.length; h++) { const k = q[h]; for (const m of [k - 1, k + 1, k - W, k + W]) { if (m < 0 || m >= d.length || d[m] >= 0 || room[m] < r) continue; const x = left + (m % W) * C, y = bottom + ((m / W) | 0) * C; if (y > L.surface - 0.5 || (y > L.surface - 2.2 && iced(x)) || shut.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + r && Math.hypot(c.x - tx, c.y - ty) > 0.1)) continue;
        const c = L.currents.find((c) => x > c.x0 && x < c.x1 && Math.abs(y - c.y) < c.half); if (c && Math.sign(c.push) === (m === k - 1 ? -1 : m === k + 1 ? 1 : 0) && w.step < c.need && !w.own.fins) continue; d[m] = d[k] + 1; q.push(m); } }
      return d;
    };
    let route, key = '';
    const p = w.you.root.position;
    const goTo = (x, y) => {
      const id = `${Math.round(L.surface)},${Math.round(x)},${Math.round(y)},${w.step},${w.doors.filter((c) => c.broken).length}`; if (id !== key) { route = flow(x, y); key = id; }
      let k = cell(p.x, p.y); if (route[k] < 0) { let best = 1e9, b = k; for (let a = -4; a <= 4; a++) for (let c = -4; c <= 4; c++) { const m = k + a * W + c, e = Math.hypot(a, c); if (route[m] >= 0 && e < best) { best = e; b = m; } } k = b; }
      if (route[k] < 0) return false;
      if (route[k] < 3) return s.steerTo(x, y), true;
      const open = (m) => { const x = left + (m % W) * C, y = bottom + ((m / W) | 0) * C; for (let i = 1; i <= 6; i++) if (f.solid(p.x + (x - p.x) * i / 6, p.y + (y - p.y) * i / 6) < w.you.size * 0.55) return false; return true; };
      for (let i = 0; i < 8; i++) { let best = k; for (const m of [k - 1, k + 1, k - W, k + W, k - W - 1, k - W + 1, k + W - 1, k + W + 1]) if (route[m] >= 0 && route[m] < route[best]) best = m; if (i > 1 && !open(best)) break; k = best; }
      s.steerTo(p.x + (left + (k % W) * C - p.x) * 2.2, p.y + (bottom + ((k / W) | 0) * C - p.y) * 2.2); return true;
    };
    let t = 1000, sec = 0, back = 3, bites = 0, fry = 0, carry = false, cant = '', still = 0, ox = 0, oy = 0; const picks = [], errors = [], stuck = [];
    const eat = () => { let best, bd = 1e9; for (const q of w.shoal) { if (q.size >= w.you.size * 0.88 || q.caught !== null) continue; const a = q.root.position, d = Math.hypot(a.x - p.x, a.y - p.y) + Math.max(0, 1 - f.solid((a.x + p.x) / 2, (a.y + p.y) / 2)) * 9; if (d < bd) { bd = d; best = a; } } if (!best) return; if (bd < 6) s.steerTo(best.x, best.y); else goTo(best.x, best.y); };
    // Behind a cracked wall: dash into it. Behind a stone door: first touch the plates.
    let known = 0;
    const crackTo = (x, y) => { const i = f.secretAt(x, y); if (i < 0 || w.found.has(i)) return false; const c = L.secrets[i], gx = f.solid(c.x + 0.6, c.y) - f.solid(c.x - 0.6, c.y), gy = f.solid(c.x, c.y + 0.6) - f.solid(c.x, c.y - 0.6), gl = Math.hypot(gx, gy) || 1; if (Math.hypot(c.x - p.x, c.y - p.y) < 3.4 && w.dash <= 0) { s.steerTo(c.x + (c.x - p.x) * 3, c.y + (c.y - p.y) * 3); space(); return true; } return goTo(c.x + gx / gl * 1.8, c.y + gy / gl * 1.8) || pressPlate(); };
    const pressPlate = () => { const b = w.plates.find((b) => !b.on && flow(b.x, b.y)[cell(p.x, p.y)] >= 0); return b ? goTo(b.x, b.y) : w.doors.some((d) => d.look === 'gate' && !d.broken && w.plates.filter((q) => q.door === d).every((q) => q.on)); };
    const travel = (x, y) => { if (w.air > 0) return true; if (w.found.size !== known) { known = w.found.size; survey(); key = ''; } if (L.secrets && crackTo(x, y)) return true; if (goTo(x, y)) { across = 0; run = 0; return true; } if (!(L.walls?.length) && pressPlate()) return true;
      // Over the wall whose far shore leads there and whose near shore you can swim to: a hollow trunk can lie to the other side of where you are heading.
      const there = flow(x, y), here = flow(p.x, p.y), shore = (from, q, side) => { for (let d = 3 + (q.wide ?? 0); d < 9 + (q.wide ?? 0); d++) if (from[cell(q.x + side * d, L.surface - 4)] >= 0) return true; return false; };
      const over = (L.walls ?? []).filter((q) => q.need <= w.step).flatMap((q) => [-1, 1].map((side) => [q, side])).find(([q, side]) => shore(here, q, side) && shore(there, q, -side));
      if (over) { across = -over[1]; return hop(x, over[0], over[1]); }
      if (pressPlate()) return true; across = Math.sign(x - p.x); return hop(x); };
    const full = () => w.step >= L.full;
    // Over a wall between two pools: line up beside it, swim up at a slant, dash, and steer across. At a spring the bubbles do the work.
    const space = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' }));
    const iced = (x) => w.ice.some((c) => c.need > w.step + w.own.horn && Math.abs(c.x - x) < c.half + 0.6);
    let run = 0, leaps = 0; const bitBy = {};
    const hop = (x, known, from) => {
      const wall = known ?? (L.walls ?? []).filter((q) => (q.x - p.x) * (x - p.x) > 0 && Math.abs(q.x - p.x) < Math.abs(x - p.x) && q.need <= w.step).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
      if (!wall) return false; const side = from ?? (Math.sign(p.x - wall.x) || 1);
      if (wall.spring) { const q = L.springs.filter((q) => (q.x - wall.x) * side > 0).sort((a, b) => Math.abs(a.x - wall.x) - Math.abs(b.x - wall.x))[0]; return Math.abs(p.x - q.x) < 1 && p.y > L.surface - 9 ? s.steerTo(q.x + (q.x - p.x), p.y + 4) : goTo(q.x, L.surface - 5); }
      let at = wall.x + side * 3; while (iced(at) || f.solid(at, L.surface - 4) < w.you.size + 0.4 || f.solid(at, L.surface - 1) < w.you.size + 0.6) at += side * 0.5; at += side;
      if (run > 0) { run--; s.steerTo(p.x - side * 1.6, p.y + 5); if (p.y > L.surface - 2.6) space(); return true; }
      if (Math.hypot(p.x - at, p.y - L.surface + 4.5) < 1 && w.dash <= 0) { run = 12; leaps++; return true; }
      return Math.hypot(p.x - at, p.y - L.surface + 4.5) < 1 ? s.steerTo(at, L.surface - 4.5) : goTo(at, L.surface - 4.5);
    };
    let across = 0, lure, warming = false;
    const fliers = () => { const out = []; w.place.group.traverse((o) => { if (o.userData.flyer === 'raider' && o.visible) out.push(o.position); }); return out; };
    const rays = () => { const out = []; w.place.group.traverse((o) => { if (o.userData.flyer === 'meal' && o.visible) out.push(o.position); }); return out; };
    const catchRay = () => {
      const open = (q) => !(L.walls ?? []).some((c) => (c.x - p.x) * (c.x - q.x) < 0), near = rays().filter(open).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)), low = near.find((q) => q.y < L.surface + 4.3);
      if (w.air > 0) { const q = near[0]; return q && s.steerTo(p.x + (q.x - p.x) * 2, p.y); }
      if (run > 0) { run--; s.steerTo(p.x + (low ? Math.max(-3, Math.min(3, low.x - p.x)) : 0), p.y + 5); if (p.y > L.surface - 2.6) space(); return; }
      if (low) { if (Math.abs(low.x - p.x) < 2 && p.y < L.surface - 3 && w.dash <= 0) { run = 12; return; } return goTo(low.x, L.surface - 4.5) || s.steerTo(low.x, L.surface - 4.5); }
      const q = [...(L.springs ?? [])].filter(open).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]; return q && (Math.abs(q.x - p.x) < 1 ? s.steerTo(q.x, p.y + 4) : goTo(q.x, L.surface - 4));
    };
    const act = () => {
      if (w.air > 0 && across) return s.steerTo(p.x + across * 6, p.y);
      if (still > 5) throw new Error('gave up: stuck');
      if (g.kind === 'escape' && full() && more() && !(L.walls?.length)) { const q = w.pearls.find((q) => !q.taken); return goTo(q.x, q.y); }
      if (g.kind === 'escape') { let q, qd = 7; if (!full()) for (const o of w.shoal) { const a = o.root.position, d = Math.hypot(a.x - p.x, a.y - p.y); if (o.size < w.you.size * 0.88 && o.caught === null && a.x > p.x - 1 && d < qd && [0.25, 0.5, 0.75].every((k) => f.solid(p.x + (a.x - p.x) * k, p.y + (a.y - p.y) * k) > 0.3)) { qd = d; q = a; } } return q ? s.steerTo(q.x, q.y) : travel(...g.at) || eat(); }
      // A little one can wait behind a crystal: grow until you can break it.
      if (g.kind === 'fry' && !carry && w.doors.some((c) => !c.broken && c.need < 9 && c.need > w.step)) return eat();
      if (g.kind === 'fry' && fry < g.at.length) { const label = document.querySelector('.goal').textContent, home = Number(label.match(/(\d+) of/)[1]); if (home > fry) { fry = home; carry = false; } if (fry >= g.at.length) return; const [x, y] = carry ? coralAt : g.at[fry]; const off = Math.hypot(p.x - x, p.y - y); if (!carry && document.querySelector('.msg')?.textContent.startsWith('Found one') && off < 3) carry = true; if (g.frozen) { if (!carry && off < 2.6 && w.dash <= 0) { s.steerTo(x, y); return space(); } } if (travel(x, y)) return; }
      if (L.cold !== undefined && p.y < L.cold && (w.chill > 0.6 || warming)) { warming = w.chill > 0.1; const v = [...w.place.vents].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y))[0]; if (warming) return goTo(v[0], v[1] + 1.6); }
      if (!full()) return eat();
      if (wantPearls) { const q = w.pearls.find((q) => !q.taken && q.y < L.surface); if (q) return travel(q.x, q.y) || (cant = `pearl ${q.x},${q.y} from ${p.x.toFixed(1)},${p.y.toFixed(1)}`); }
      if (g.kind === 'rays') { across = 0; return catchRay(); }
      if (g.kind === 'relics') { const [x, y] = g.at.find((_, i) => !lit.has(i)) ?? g.at[0]; if (Math.hypot(p.x - x, p.y - y) < 1.2) lit.add(g.at.findIndex((q) => q[0] === x)); return travel(x, y) || (cant = `relic ${x},${y}`); }
      if (g.kind === 'crystals' && w.doors.some((c) => !c.broken && c.look === 'crystal')) { const all = w.doors.filter((c) => !c.broken && c.look === 'crystal'), c = all.find((c) => flow(c.x, c.y)[cell(p.x, p.y)] >= 0) ?? all[0]; return c && (travel(c.x, c.y) || (cant = 'crystal')); }
      if (g.kind === 'hunt') { const q = w.predators.find((q) => q.marked && !q.eaten); if (!q) return; const a = q.root.position; if (L.icicles && q.frozen <= 0 && q.size >= w.you.size * 0.9) { const near = L.icicles.filter(([x, y]) => Math.hypot(x - q.home.x, y - q.home.y) < 10).map(([x]) => x), ends = [Math.min(...near) - 1, Math.max(...near) + 1]; lure ??= 0; if (Math.abs(p.x - ends[lure % 2]) < 1.5 && Math.abs(p.y - q.home.y) < 3) lure++; return goTo(ends[lure % 2], q.home.y); } return Math.hypot(a.x - p.x, a.y - p.y) < 5 ? s.steerTo(a.x, a.y) : travel(a.x, a.y); }
      if (g.kind === 'lanterns') { const marks = g.at.filter((_, i) => !lit.has(i)); if (!marks.length) return; const [x, y] = marks[0]; let fy = y; while (f.solid(x, fy) > 0) fy -= 0.1; travel(x, fy + 1.6); if (Math.hypot(p.x - x, p.y - fy - 1.2) < 2.4) lit.add(g.at.indexOf(marks[0])); return; }
      if (g.kind === 'cave') return travel(...g.at);
      if (g.kind === 'giant' && L.icicles) { const b = boss(); if (!b) return eat(); let ice = false; w.place.group.traverse((o) => { if (o.isMesh && o.visible && o.renderOrder === 2 && o.scale.x > 2) ice = true; }); if (ice) { if (Math.hypot(b.x - p.x, b.y - p.y) < 7 && w.dash <= 0) { s.steerTo(b.x, b.y); return space(); } return goTo(b.x, b.y + 3.4); } const spots = [-27, -7, 7, 27].filter((x) => L.icicles.some(([a]) => (a - x) * (a - b.x) < 0)); spots.sort((a, c) => Math.abs(a - p.x) - Math.abs(c - p.x)); return goTo(spots[0] ?? -27, -6); }
      // Touch a plate, then wait with the block between you and the Warden.
      if (g.kind === 'giant' && L.drops) { const b = boss(); if (!b) return eat(); const blocks = w.doors.filter((d) => d.look === 'block'), i = blocks.findIndex((d) => d.hit.value > 0.3 && !d.broken); if (i >= 0) { const side = Math.sign(L.drops[i].x - b.x) || 1; return goTo(L.drops[i].x + side * 7, -8); } const at = L.drops.map((d) => d.plate).sort((a, c) => Math.abs(a[0] - p.x) - Math.abs(c[0] - p.x))[0]; return goTo(...at); }
      if (g.kind === 'giant') { const b = boss(); if (!b) return eat(); let best, bd = 1e9; for (const c of w.doors) { if (c.broken) continue; const dx = c.x - b.x, dy = c.y - b.y, l = Math.hypot(dx, dy) || 1, x = c.x + dx / l * 5, y = c.y + dy / l * 5, d = Math.hypot(x - p.x, y - p.y) + (f.solid(x, y) < 1.2 ? 50 : 0); if (d < bd) { bd = d; best = [x, y]; } } if (best) goTo(...best); }
    };
    const more = () => wantPearls && !cant && w.pearls.some((q) => !q.taken && q.y < L.surface); const lit = new Set(); let cy = L.start[1]; while (f.solid(L.start[0], cy) > 0) cy -= 0.1; const coralAt = [L.start[0], cy + 1.35]; const boss = () => { let b; w.place.group.traverse((o) => { if (o.isGroup && o.visible && o.children[0]?.isGroup && o.position.y < L.surface && !o.userData.flyer && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1) b = o.position; }); return b; };
    // Nobody swims through rock or through each other: how deep noses and tails get into rock, and frames with one fish inside another.
    let big; const seen = { hunterInRock: 0, giantInRock: 0, rockFrames: 0, inside: 0, bigInside: 0 };
    const deep = (o, size) => Math.min(...[1.5, 0.8, 0, -0.8, -1.4].map((k) => f.solid(o.position.x + Math.cos(o.rotation.y) * k * size, o.position.y + Math.sin(o.children[0].rotation.z) * k * size)));
    const look = (i) => {
      const fish = [w.you, ...w.predators.filter((q) => q.away <= 0), ...w.shoal].filter((q) => q.caught === null);
      for (const q of w.predators) if (q.away <= 0 && q.caught === null) seen.hunterInRock = Math.max(seen.hunterInRock, -deep(q.root, q.size));
      if (w.air <= 0 && !w.iced) for (let a = 0; a < fish.length; a++) for (let c = a + 1; c < fish.length; c++) { const [m, n] = [fish[a], fish[c]]; if (m.root.position.distanceTo(n.root.position) < (m.size + n.size) * 0.4) { seen.inside++; if (m.size > 0.5 * w.you.size && n.size > 0.5 * w.you.size) seen.bigInside++; } }
      if (i % 120 === 0) { big = undefined; w.place.group.traverse((o) => { if (o.isGroup && !o.userData.flyer && ['giant', 'escape'].includes(g.kind) && o.scale.x > 2.3 && o.scale.x < 3.4 && Math.abs(o.position.z) < 0.1 && o.children[0]?.isGroup) big = o; }); }
      if (big?.visible) { const d = -deep(big, big.scale.y); seen.giantInRock = Math.max(seen.giantInRock, d); if (d > 0.3) seen.rockFrames++; }
    };
    try { for (let i = 0; i < 60 * 420; i++) { t += 1 / 60; sec += 1 / 60;
      if (document.querySelector('.lost')) break;
      if (document.querySelector('.win')) { if (!more() || g.kind === 'escape') break; document.querySelector('.stay').click(); }
      if (document.querySelector('.evolve')) { const c = [...document.querySelectorAll('.card')]; const id = c[picks.length % c.length].dataset.id; picks.push(id); s.pick(id); key = ''; }
      const leave = document.querySelector('.finish'); if (leave && !more()) leave.click(); if (i % 4 === 0) act(); if (w.air > 0 && w.air < 0.05) run = 0; if (w.hearts < back) { bites++; const d = (f) => Math.hypot(f.root.position.x - p.x, f.root.position.y - p.y) - f.size * 2, by = [...w.predators.filter((f) => f.away <= 0).map((f) => [d(f), 'hunter']), ...w.eels.map((f, i) => [d(f), 'eel' + i]), ...fliers().map((q) => [Math.hypot(q.x - p.x, q.y - p.y) - 1, 'flier'])].sort((a, b) => a[0] - b[0])[0]; const who = by && by[0] < 3 ? by[1] : 'giant'; bitBy[who] = (bitBy[who] ?? 0) + 1; } back = w.hearts;
      if (i % 600 === 599) { if (Math.hypot(p.x - ox, p.y - oy) < 0.8) { still++; stuck.push(`${p.x.toFixed(1)},${p.y.toFixed(1)} size ${w.step} wish ${w.wish.x.toFixed(1)},${w.wish.y.toFixed(1)}`); } ox = p.x; oy = p.y; }
      s.frame(1 / 60, t); look(i); } } catch (e) { errors.push(e.stack.slice(0, 300)); }
    return { level: n, solid: Object.values(seen).map((v) => +v.toFixed(1)).join('/'), won: !!document.querySelector('.win'), seconds: Math.round(sec), size: w.step, pearls: w.pearls.filter((q) => q.taken).length + '/' + w.pearls.length, bites, bitBy, lost: !!document.querySelector('.lost'), picks: picks.join(','), ...(leaps && { leaps }), goal: document.querySelector('.goal').textContent, at: [p.x.toFixed(1), p.y.toFixed(1)].join(), ...(cant && { cant }), ...(still && { stoodStill: still, stuck: [...new Set(stuck)].slice(0, 6), room: f.solid(p.x, p.y).toFixed(2), wish: [w.wish.x.toFixed(1), w.wish.y.toFixed(1)].join(), around: [[1,0],[-1,0],[0,1],[0,-1],[0,-2],[0,-3]].map(([a, b]) => f.solid(p.x + a, p.y + b).toFixed(1)).join() }), ...(errors.length && { errors }) };
  }, [n, wantPearls]);
  console.log(JSON.stringify(r));
}
await close();
