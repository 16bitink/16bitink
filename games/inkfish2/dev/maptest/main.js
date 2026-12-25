// InkFish 2, first map: eat, grow, pick a card at every growth stage, and open more of the sea.
import * as THREE from 'three';
import { WORLD, START, SIZES, POINTS, CURRENT, solid, daylight, bodyRadius, breaks, currentPush, swimSpeed, inCurrent } from './field.js';
import { ABILITIES, deal, fresh, take } from './evolve.js';
import { shared, seaMaterial } from './sea.js';
import { useLamps, makeHalos, makePlankton, makeSparks, makeShafts, makeJellies } from './glow.js';
import { makeRock, makeLight, ledges, makeCrystals, makeSurface, makePearls } from './world.js';
import { renderer, scene, camera, sun, rnd, range, T, G, PLANTS, PREY, makeFish, mouthAt, pose, scatter, relief, makeBackdrop, fit, onFit, pace } from './stage.js';

const $ = (id) => document.getElementById(id), FISH = 'ribbonfin', HEARTS = 3, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
const lamps = [], lamp = (x, y, z, color, power, halo, more = {}) => { const l = { p: new THREE.Vector3(x, y, z), color: new THREE.Color(color), power, halo, ...more }; lamps.push(l); return l; };

// ---- the place ----
shared.uFog.value.set('#1a36b4'); makeLight(); makeRock(scene, T); makeSurface(scene); const moveBack = makeBackdrop(), crystals = makeCrystals(scene, rnd), pearls = makePearls(scene, lamp);
for (const c of crystals) c.lamp = lamp(c.x, c.y, 0.8, c.color, 2.6, 2.8, { shine: 0.5 });
const LOOK = { finger: { shape: [1.31, 0.4], glow: 1.5, light: ['#25e6ff', 0.75] }, fan: { shape: [1.62, 0.1], glow: 1.1, light: ['#ff2fc0', 0.5] }, trumpet: { shape: [1.15, 0.35], glow: 1.2, light: ['#ff4f9e', 0.95] }, dome: { shape: [1.5, 0.45], glow: 1.7, light: ['#4a62ff', 0.6] } };
{
  const spots = { finger: [], fan: [], trumpet: [], dome: [] }; let n = 0;
  for (const l of ledges(rnd)) { if (rnd() > (l.dark > 0.75 ? 0.4 : 0.66)) continue; const k = PLANTS[Math.floor((Math.sin(l.x * 0.21) * 0.5 + 0.5 + rnd() * 0.9) * 2.1) % 4], s = Math.min(range(1, 2.5), l.room * 1.1 + 0.4), z = range(-4, -1); spots[k].push([l.x, l.y - 0.12 * s, z, s, range(-0.35, 0.35)]);
    if (n++ % 4 === 0) { const [c, up] = LOOK[k].light; lamp(l.x, l.y + up * s, z + 0.9, c, 1.7 + s * 0.4, 1.3 + s * 0.5); } }
  for (const k of PLANTS) scatter(relief(...LOOK[k].shape), seaMaterial({ map: T[k], normals: T[k + '_n'], kind: 'relief', cut: true, sway: k === 'fan' ? 1.4 : 0, wet: 0.25, thin: k === 'fan' ? 1 : 0.35, glow: { value: LOOK[k].glow } }), spots[k]);
}
const jellies = [[-48, 1, -3, 0.9, '#ff5fd2'], [-29, 2.5, -4, 0.8, '#46d9ff'], [-14, 3.4, -3.4, 1, '#b07bff'], [2, 3.2, -4, 0.7, '#46ffd0'], [40, 2, -3, 1.2, '#ff5fd2'], [50, -4, -4, 1, '#46d9ff'], [33, -13, -3, 1, '#b07bff'], [45, -17, -4, 1.4, '#ff5fd2'], [38, -26, -3, 0.9, '#46ffd0'], [50, -27, -4, 0.8, '#8f7bff'], [-7, -15.6, -3, 0.6, '#46d9ff']].map(([x, y, z, s, c]) => ({ ...lamp(x, y, z, c, 1.6, s * 2.6, { shine: 0.55 }), x, y, z, s }));
const moveJellies = makeJellies(scene, jellies); makeShafts(scene, [[-54, -7, 7, '#58c8ff'], [-26, -7, 8, '#a06bff'], [-20, -6, 4, '#4fe3ff'], [-8, -8, 7, '#d25cff'], [3, -7, 6, '#4fc4ff'], [40, -8, 9, '#a06bff'], [47, -7, 5, '#4fe3ff']]);
const VENTS = [[37, -33.2], [48, -32.4], [-7, -21], [22, -32.6], [-52, -15.4]].map(([x, y]) => { while (solid(x, y) < 0) y += 0.1; return { x, y, lamp: lamp(x, y + 0.9, 0.2, '#ff7a1f', 2.2, 2.2) }; });
scatter(G.rocks, seaMaterial({ map: T.rock, scale: 0.3, tint: '#7f78c8' }), VENTS.map((v) => [v.x, v.y - 0.1, -0.7, 0.45, 1]));

// ---- who lives here ----
const you = makeFish('player', 'player', SIZES[0]); you.root.position.set(START.x, START.y, 0);
const state = { step: 1, points: 0, hearts: HEARTS, own: fresh(), eaten: 0, safe: 0, dash: 0, healing: 0, pearls: 0, paused: false, pending: 0, won: false };
const yours = lamp(0, 0, 0, '#5fd8ff', 2, 2, { always: true, shine: 0.45, behind: 2.3 });
const free = (x, y, r) => x > WORLD.left + 2 && x < WORLD.right - 2 && y < WORLD.surface - 0.6 && solid(x, y) > r;
/** Prey appear just out of sight, never inside rock. About one in five is your own size, a meal for strong jaws. */
function place(f, near = 9, far = 19) {
  const p = you.root.position; f.size = rnd() < 0.2 ? you.size * range(0.95, 1.05) : Math.max(0.17, you.size * range(0.35, 0.78)); f.caught = null; f.stun = 0;
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, r = range(near, far + i * 0.2), x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.7; if (free(x, y, 0.5 + f.size)) { f.root.position.set(x, y, 0); break; } }
  f.dir = rnd() < 0.5 ? -1 : 1; f.speed = range(0.9, 1.9); f.bob = rnd() * 6; f.shown = 0.01;
}
const shoal = Array.from({ length: 18 }, (_, i) => { const f = makeFish('prey', Object.keys(PREY)[i % 3], 0.2); f.lamp = lamp(0, 0, 0, PREY[f.skin], 0.8, 1, { shine: 0.7, behind: 1.7 }); place(f, 3, 17); return f; });
const hunters = [[-50, -7, 0.85], [-4, -3, 0.72], [39, -5, 1.2], [44, -24, 1.55], [-5, -15.6, 0.95], [23, -31, 1.3]].map(([x, y, s], i) => { const f = makeFish('hunter', 'hunter', s); f.hunter = true; f.home = { x, y }; f.root.position.set(x, y, 0); f.dir = i % 2 ? 1 : -1; f.speed = 1.1; f.bob = i * 2; f.lamp = lamp(0, 0, 0, '#ff5a1c', 1.9, 1.4 + s * 0.7, { shine: 0.35, behind: 2.4 }); return f; });
const giant = makeFish('hunter', 'hunter', 6.5); giant.base = 3.4; giant.inner.children.forEach((m) => { m.castShadow = m.receiveShadow = false; }); giant.root.position.set(4, -1, -19); giant.dir = -1;
const moveHalos = makeHalos(scene, lamps.length), plankton = makePlankton(scene, 620, rnd), sparks = makeSparks(scene, 520, plankton); onFit.push((px) => (plankton.uPx.value = px));
const burst = (p, color, n, speed, size = 1) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = speed * (0.3 + Math.random()); sparks.add(p.x, p.y, 0.5, Math.cos(a) * v, Math.sin(a) * v, i % 4 ? color : '#ffffff', (0.12 + Math.random() * 0.2) * size, 0.5 + Math.random() * 0.9); } };

// ---- what the player sees ----
let sayUntil = 0, now = 0; const say = (text, s = 2.6) => { $('msg').textContent = text; $('msg').classList.add('on'); sayUntil = now + s; };
const goal = POINTS[POINTS.length - 1]; $('bar').insertAdjacentHTML('beforeend', POINTS.slice(1, -1).map((p) => `<i style="left:${p / goal * 100}%"></i>`).join(''));
function hud() {
  const max = HEARTS + state.own.life; $('lives').innerHTML = '♥'.repeat(state.hearts) + `<b>${'♥'.repeat(max - state.hearts)}</b>`; $('lives').setAttribute('aria-label', `${state.hearts} of ${max} lives`);
  $('fill').style.width = `${Math.min(100, state.points / goal * 100)}%`; $('stage').textContent = state.step < 5 ? `Size ${state.step} of 5` : 'Full grown'; $('pearls').textContent = `Pearls ${state.pearls} of ${pearls.length}`;
  $('owned').innerHTML = Object.keys(state.own).filter((k) => state.own[k]).map((k) => `<span style="--c:${ABILITIES[k].color}">${ABILITIES[k].name}${state.own[k] > 1 ? ' ' + state.own[k] : ''}</span>`).join('');
}
/** The map draws itself as you explore. */
const chart = $('chart').getContext('2d'), CW = 264, CH = 92, seen = new Uint8Array(CW * CH), pic = chart.createImageData(CW, CH), rock = new Uint8Array(CW * CH); let chartIn = 0;
const toX = (i) => WORLD.left + (i + 0.5) * (WORLD.right - WORLD.left) / CW, toY = (j) => WORLD.top - (j + 0.5) * (WORLD.top - WORLD.bottom) / CH; for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) rock[j * CW + i] = solid(toX(i), toY(j)) < 0 ? 1 : 0;
function drawChart(dt) {
  if ((chartIn -= dt) > 0) return; chartIn = 0.15; const p = you.root.position, sx = CW / (WORLD.right - WORLD.left), ci = (p.x - WORLD.left) * sx, cj = (WORLD.top - p.y) * sx;
  for (let j = Math.max(0, cj - 16 | 0); j < Math.min(CH, cj + 16); j++) for (let i = Math.max(0, ci - 22 | 0); i < Math.min(CW, ci + 22); i++) if (((i - ci) / 22) ** 2 + ((j - cj) / 16) ** 2 < 1) seen[j * CW + i] = 1;
  for (let k = 0; k < seen.length; k++) { const c = !seen[k] ? [10, 10, 50, 150] : rock[k] ? [92, 82, 170, 255] : [38, 120, 235, 255]; pic.data.set(c, k * 4); } chart.putImageData(pic, 0, 0);
  const dot = (o, c, r) => { chart.fillStyle = c; chart.beginPath(); chart.arc((o.x - WORLD.left) * sx, (WORLD.top - o.y) * sx, r, 0, 7); chart.fill(); }, known = (o) => seen[((WORLD.top - o.y) * sx | 0) * CW + ((o.x - WORLD.left) * sx | 0)];
  for (const c of crystals) if (!c.broken && known(c)) dot(c, c.color, 3); for (const q of pearls) if (!q.taken && known(q)) dot(q, '#fff0c8', 3.5); dot(p, '#ffffff', 3.5);
}

// ---- growing and evolving ----
function offer() {
  const hand = deal(FISH, state.own); state.pending--; state.paused = true;
  $('cards').innerHTML = hand.map((k) => { const a = ABILITIES[k], n = state.own[k]; return `<button data-k="${k}" style="--c:${a.color}"><b>${a.name}${n ? ' ' + (n + 1) : ''}</b><span>${a.text}</span><small>${a.kind === 'plain' ? 'Simple boost' : 'Special ability'}</small></button>`; }).join(''); $('evolve').classList.add('on'); if (!touch) $('cards').firstChild.focus({ focusVisible: false });
}
$('cards').onclick = (e) => { const b = e.target.closest('button'); if (b) evolve(b.dataset.k); };
function evolve(k) {
  if (!state.paused) return; state.own = take(state.own, k); $('evolve').classList.remove('on'); state.paused = false; if (k === 'life') state.hearts = HEARTS + state.own.life;
  const own = state.own; you.fin.value = own.fins * 0.3; you.base = 0.8 + own.glow * 0.7; you.flash = 1; state.safe = 1.5;
  const tint = new THREE.Color('#fff'); for (const id of ['jaws', 'fins', 'glow', 'shock', 'heal']) if (own[id]) tint.lerp(new THREE.Color(ABILITIES[id].color), 0.45); you.mark.value.copy(tint);
  burst(you.root.position, ABILITIES[k].color, 80, 8, 1.4); say(ABILITIES[k].name + '!'); hud(); if (state.pending > 0) offer();
}
function gain(points) { state.points += points * (1 + state.own.appetite * 0.25); while (state.step < 5 && state.points >= POINTS[state.step]) { state.step++; you.size = SIZES[state.step - 1]; state.pending++; } hud(); }
function win() { state.won = true; say('All four pearls found! The whole sea is yours.', 8); burst(you.root.position, '#fff0c8', 140, 10, 1.5); }

// ---- the rules of the water ----
const lips = new THREE.Vector3(), aim = new THREE.Vector2(), ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), wish = new THREE.Vector2(); let steering = false, hold = 0, kick = 0;
const point = (e) => { steering = true; aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); };
renderer.domElement.addEventListener('pointermove', point); renderer.domElement.addEventListener('pointerdown', (e) => { point(e); if (e.pointerType === 'mouse') dash(); }); $('dash').onclick = () => dash(); addEventListener('keydown', (e) => { if (e.code === 'Space' && !state.paused) { e.preventDefault(); dash(); } });
function dash() { if (state.paused || state.dash > 0 || !steering) return; state.dash = 2.4 / (1 + state.own.fins * 0.5); const s = Math.max(0.01, wish.length()); you.v.x += (wish.x / s || you.dir) * 11; you.v.y += (wish.y / s || 0) * 11; you.flash = Math.max(you.flash, 0.5); burst(you.root.position, '#46d9ff', 14, 3); }
/** Pushes a circle out of the rock, along the shortest way. */
function unstick(p, ox, oy, r) { for (let i = 0; i < 3; i++) { const x = p.x + ox, y = p.y + oy, d = solid(x, y); if (d >= r) return; const e = 0.08, gx = solid(x + e, y) - solid(x - e, y), gy = solid(x, y + e) - solid(x, y - e), l = Math.hypot(gx, gy) || 1; p.x += gx / l * (r - d); p.y += gy / l * (r - d); } }
const sees = (a, b) => { for (let i = 1; i < 6; i++) if (solid(a.x + (b.x - a.x) * i / 6, a.y + (b.y - a.y) * i / 6) < 0.1) return false; return true; };
const canEat = (f) => f.size < you.size * (0.9 + state.own.jaws * 0.12) || f.stun > 0 && f.size < you.size * 1.1;

function swim(dt) {
  const p = you.root.position, own = state.own; ray.setFromCamera(aim, camera); ray.ray.intersectPlane(plane, hit); wish.set(hit.x - p.x, hit.y - p.y); const far = wish.length(); wish.normalize().multiplyScalar(steering ? Math.min(swimSpeed(state.step, own), far * 2.4) : 0);
  you.v.lerp(wish, Math.min(1, dt * 4)); let vx = you.v.x; if (inCurrent(p.x, p.y)) { vx += currentPush(state.step, own); if (state.step < CURRENT.need && !own.fins && you.v.x > 2 && now > sayUntil) say('The current is too strong. Grow to size 4, or find long fins.'); }
  p.x += vx * dt; p.y = Math.min(WORLD.surface - 0.5, p.y + you.v.y * dt); const r = bodyRadius(you.size); unstick(p, you.dir * you.size * 0.95, 0, r * 0.8); unstick(p, 0, 0, r); if (Math.abs(you.v.x) > 0.5) you.dir = Math.sign(you.v.x);
  for (const c of crystals) { if (c.broken) continue; const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), reach = c.r + r; if (d > reach) continue;
    if (breaks(c, state.step, own)) { c.broken = true; c.mesh.visible = false; c.lamp.power = c.lamp.halo = 0; burst(c, c.color, 130, 9, 1.7); hold = 0.09; kick = 0.3; you.chomp = you.flash = 1; say('Crystal broken!'); }
    else { p.x += dx / d * (reach - d); p.y += dy / d * (reach - d); if (c.hit <= 0) { c.hit = 1; burst(lips, c.color, 10, 3); say(`Too hard. Grow to size ${c.need}, or find strong jaws.`); } } }
  for (const q of pearls) if (!q.taken && Math.hypot(q.x - p.x, q.y - p.y) < 0.6 + you.size) { q.taken = true; q.mesh.visible = false; q.lamp.power = q.lamp.halo = 0; state.pearls++; you.flash = 1; burst(q, '#fff0c8', 70, 6, 1.3); say(`Pearl from ${q.name}!`); gain(4); if (state.pearls === pearls.length) win(); }
  pose(you, dt);
}
/** Your mouth opens as prey comes close in front, and the bite starts when it is within reach. */
function seek(f) {
  const q = f.root.position, p = you.root.position, gap = Math.hypot(q.x - lips.x, q.y - lips.y), ahead = (q.x - p.x) * you.dir > -0.3 * you.size; if (!steering || !ahead || !canEat(f)) return;
  const reach = 1 + state.own.jaws * 0.35; you.want = Math.max(you.want, 1 - THREE.MathUtils.smoothstep(gap, 1.1 * you.size * reach + f.size, 3.6 * you.size * reach + f.size)); if (gap > you.size * 0.95 * reach + f.size * 1.5 || you.shut > 0) return;
  f.caught = 0; f.from.copy(q); you.v.x += (q.x - p.x) * 3; you.v.y += (q.y - p.y) * 3; const c = PREY[f.skin] ?? '#ff5a1c'; for (let i = 0; i < 10; i++) { const a = Math.random() * 6.28, r = 0.5 + Math.random() * 0.6; sparks.add(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, 0.3, (lips.x - q.x) * 3 - Math.cos(a) * r * 4, (lips.y - q.y) * 3 - Math.sin(a) * r * 4, c, 0.1, 0.35); }
}
function drawIn(f, dt) {
  f.caught += dt / 0.15; you.want = 1; const k = Math.min(1, f.caught), e = k * k, m = mouthAt(you, new THREE.Vector3(), 0.86); f.root.position.set(f.from.x + (m.x - f.from.x) * e, f.from.y + (m.y - f.from.y) * e, 0); f.shown = f.size * (1 - e * 0.72); if (k < 1) return;
  const c = PREY[f.skin] ?? '#ff5a1c', big = f.hunter || f.size > you.size * 0.9; mouthAt(you, m, 0.95); burst(m, c, big ? 70 : 34, big ? 7 : 4.8); yours.color.set(c); you.gape.value *= 0.3; you.shut = 0.13; you.chomp = you.flash = 1; hold = big ? 0.09 : 0.045; kick = big ? 0.2 : 0.08; state.eaten++;
  if (state.own.heal && ++state.healing % 8 === 0 && state.hearts < HEARTS + state.own.life) { state.hearts++; say('A life back!'); }
  if (f.hunter) { f.caught = null; f.away = 25; f.root.position.set(f.home.x, f.home.y, 0); f.root.visible = false; f.lamp.halo = f.lamp.power = 0; say('You ate a predator!'); gain(5); } else { gain(f.size > you.size * 0.9 ? 2 : 1); place(f); }
}
function drift(f, dt, t) {
  const q = f.root.position, p = you.root.position; if (Math.hypot(q.x - p.x, q.y - p.y) > 25) place(f, 13, 20); f.v.set(f.dir * f.speed, Math.sin(t * 0.8 + f.bob) * 0.5);
  const d = Math.hypot(p.x - q.x, p.y - q.y); if (state.own.glow && canEat(f) && d < 5 + state.own.glow * 2 && d > 1) { f.v.x += (p.x - q.x) / d * 1.1; f.v.y += (p.y - q.y) / d * 1.1; if (Math.abs(p.x - q.x) > 1) f.dir = Math.sign(p.x - q.x); }
  if (solid(q.x + f.dir * (0.9 + f.size), q.y) < 0.25) f.dir *= -1; q.x += f.v.x * dt; q.y = Math.min(WORLD.surface - 0.6, q.y + f.v.y * dt); unstick(q, 0, 0, 0.2 + f.size * 0.7);
}
/** Predators keep to their own waters, gape and lunge when you cross in front, and lose you behind rock. */
function hunt(f, dt, t) {
  const q = f.root.position, p = you.root.position; if (f.away > 0) { f.away -= dt; if (f.away <= 0) { f.root.visible = true; f.shown = 0.01; f.lamp.halo = 1.4 + f.size * 0.7; f.lamp.power = 1.9; } return; }
  f.v.set(f.dir * f.speed, Math.sin(t * 0.6 + f.bob) * 0.35 + (f.home.y - q.y) * 0.25); if (f.stun > 0) f.v.multiplyScalar(0.1); if (Math.abs(q.x - f.home.x) > 7 && Math.sign(q.x - f.home.x) === f.dir) f.dir *= -1; if (solid(q.x + f.dir * f.size * 2.1, q.y) < 0.4) f.dir = Math.sign(f.home.x - q.x) || -f.dir;
  const m = mouthAt(f, new THREE.Vector3(), 0.95), gap = Math.hypot(p.x - m.x, (p.y - m.y) * 1.5), ahead = (p.x - m.x) * f.dir > -you.size, bold = steering && f.stun <= 0 && f.shut <= 0 && state.safe <= 0 && !canEat(f) && gap < 8 && sees(q, p);
  if (bold && !ahead && gap < 6) f.dir = Math.sign(p.x - q.x) || f.dir; if (bold && ahead) { f.want = 1 - THREE.MathUtils.smoothstep(gap, 1.7 + you.size, 5 + you.size); f.v.x += f.dir * f.want * 2.9; f.v.y += Math.sign(p.y - m.y) * f.want * 1.5; }
  q.x += f.v.x * dt; q.y += f.v.y * dt; unstick(q, 0, 0, f.size * 0.6); if (bold && gap < you.size * 1.5 + f.size * 0.25) bitten(f, m);
}
function bitten(f, m) {
  const p = you.root.position, away = Math.sign(p.x - f.root.position.x) || 1; f.chomp = f.flash = 1; f.shut = 0.9; f.gape.value *= 0.3; burst(m, '#ff5a1c', 40, 6); you.v.set(away * 13, 3); state.safe = 1.8; state.hearts--; hold = 0.07; kick = 0.22;
  if (state.own.shock) { f.stun = 4; burst(p, '#ffe14b', 90, 11, 1.4); say('Shocked it!'); }
  if (state.hearts <= 0) { p.set(START.x, START.y, 0); you.v.set(0, 0); state.points = POINTS[state.step - 1]; state.hearts = HEARTS + state.own.life; state.safe = 3; say('Back to the start. You keep your size and abilities.', 4); for (const s of shoal) place(s, 4, 17); } hud();
}

// ---- everything that glows ----
const CYAN = new THREE.Color('#5fd8ff'); let wake = 0;
function live(dt, t) {
  const p = you.root.position, near = (o, d) => Math.hypot(o.x - p.x, o.y - p.y) < d; for (wake += dt * you.v.length() * 6; wake > 1; wake--) sparks.add(p.x - you.dir * you.shown * 1.7 + range(-0.2, 0.2), p.y + range(-0.4, 0.4) * you.shown, range(-0.2, 0.3), -you.v.x * 0.1, range(-0.3, 0.3), rnd() < 0.5 ? '#ff3fd0' : '#35e8ff', range(0.07, 0.17), range(0.6, 1.4));
  for (const v of VENTS) { if (near(v, 17) && rnd() < dt * 16) sparks.add(v.x + range(-0.18, 0.18), v.y + 0.4, -0.4, range(-0.25, 0.25), range(1, 2), rnd() < 0.6 ? '#ff7a1f' : '#ffd060', range(0.07, 0.2), range(1.4, 3), 0.9); v.lamp.power = 2 + Math.sin(t * 9 + v.x) * 0.3; }
  if (near({ x: 14, y: CURRENT.y }, 20)) for (let i = rnd() < dt * 45 ? 1 : 0; i > 0; i--) sparks.add(range(CURRENT.x0 + 2, CURRENT.x1 + 1), CURRENT.y + range(-1.4, 1.4), range(-0.8, 0.8), -16, 0, '#9fe8ff', range(0.08, 0.16), range(0.6, 1.1));
  const glow = state.own.glow; yours.color.lerp(CYAN, Math.min(1, dt * 0.5)); yours.p.set(p.x + you.dir * 0.4, p.y + 0.2, 1.5); yours.power = 1.7 + you.size + glow * 3.4 + you.flash * 1.6; yours.halo = 1.2 + you.size * 1.5 + glow * 1.1 + you.flash * 0.5;
  for (const q of pearls) if (!q.taken) q.mesh.position.y = q.y + Math.sin(t * 1.6 + q.x) * 0.15; for (const c of crystals) { c.hit = Math.max(0, c.hit - dt * 1.2); c.mesh.material.uniforms.uHit.value = c.hit * 0.6; }
  const g = giant.root.position; g.x += giant.dir * 1.3 * dt; g.y = -1 + Math.sin(t * 0.15) * 0.8 + Math.min(0, camera.position.y + 2) * 0.8; giant.v.set(giant.dir * 1.3, 0); giant.want = Math.max(0, Math.sin(t * 0.45)) ** 6 * 0.8; if (Math.abs(g.x) > 70) giant.dir = -Math.sign(g.x); pose(giant, dt);
  moveJellies(t); sparks.step(dt); plankton.uPush.value.copy(p); useLamps(lamps, camera.position.x, camera.position.y); moveHalos(lamps);
}
function look(dt, t) {
  const p = you.root.position, k = Math.min(1, dt * 3.2), tall = innerHeight > innerWidth ? 7 : 0, c = camera.position; c.z += (15.5 + you.size * 6.5 + tall - c.z) * k; c.x += (THREE.MathUtils.clamp(p.x + you.v.x * 0.25, WORLD.left + 9, WORLD.right - 9) - c.x) * k; c.y += (THREE.MathUtils.clamp(p.y + you.v.y * 0.2 + 0.7, WORLD.bottom + 6, 2.2) - c.y) * k;
  const jolt = CALM ? 0 : kick; camera.lookAt(c.x + Math.sin(t * 90) * jolt, c.y - 0.7 + Math.cos(t * 77) * jolt, 0); sun.position.set(c.x - 7, c.y + 15, 14); sun.target.position.set(c.x, c.y, 0); moveBack(Math.min(1, daylight(c.x, Math.min(c.y, 2)) + 0.1));
}
let quiet = false;
function frame(real, t) {
  let dt = state.paused ? 0 : real; if (hold > 0) { hold -= dt; dt *= 0.12; } kick = Math.max(0, kick - real * 0.7); state.safe = Math.max(0, state.safe - dt); state.dash = Math.max(0, state.dash - dt); $('dash').disabled = state.dash > 0; shared.uTime.value = t;
  if (dt) { swim(dt); mouthAt(you, lips); for (const f of [...shoal, ...hunters]) { if (f.caught !== null) drawIn(f, dt); else { if (f.hunter) hunt(f, dt, t); else drift(f, dt, t); if (!(f.away > 0)) seek(f); } pose(f, dt); } you.root.visible = state.safe <= 0 || state.safe > 9 || state.paused || Math.sin(t * 28) > -0.5; live(dt, t); drawChart(dt); if (state.pending > 0 && !state.paused && hold <= 0 && you.flash < 0.6) offer(); }
  if (now > sayUntil) $('msg').classList.remove('on'); look(real, t); if (!quiet) renderer.render(scene, camera);
}
addEventListener('resize', fit); camera.position.set(START.x, START.y, 18); fit(); hud(); say(touch ? 'Drag to swim. Eat smaller fish and find four pearls.' : 'Move the mouse to swim, click to dash. Eat smaller fish and find four pearls.', 6);
let last = 0; renderer.setAnimationLoop((ms) => { const real = (ms - last) / 1000 || 0.016; last = ms; now = ms / 1000; if (real < 0.5) pace(real); frame(Math.min(0.05, real), now + 3); });

// For the test scripts only.
const at = (x, y) => { you.root.position.set(x, y, 0); you.v.set(0, 0); camera.position.set(x, y, camera.position.z); for (const f of shoal) place(f, 4, 17); };
let sim = 1000;
const run = (s, each = () => {}) => { renderer.setAnimationLoop(null); quiet = true; for (let i = 0; i < s * 60; i++) { sim += 1 / 60; now = sim; if (each(i / 60) === false) break; frame(1 / 60, sim); } quiet = false; };
const cost = (n = 60) => { renderer.setAnimationLoop(null); const px = new Uint8Array(4), gl = renderer.getContext(), a = performance.now(); for (let i = 0; i < n; i++) { sim += 1 / 60; now = sim; frame(1 / 60, sim); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return (performance.now() - a) / n; };
window.artTest = { run, cost, solid, message: () => $('msg').textContent, renderer, camera, you, state, shoal, hunters, crystals, pearls, at, evolve, gain, offer, steer: (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera); steering = true; aim.set(v.x, v.y); }, calm: () => { state.safe = 1e9; } };
