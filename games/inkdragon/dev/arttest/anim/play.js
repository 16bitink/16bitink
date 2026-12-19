// Animation test page. Default: play as a built monster (arrows/WASD or click to move, walk into treats to eat).
// ?mode=lineup: eight random monsters cycling idle, walk and chomp, for review GIFs.
// ?capture=1: no animation loop; render.mjs drives window.tick(ms) frame by frame.
import { loadKit, buildMonster, randomChoice, COATS } from './monster.js';
import { newState, advance, startChomp, drawMonster, FRAME_W, FRAME_H } from './pose.js';

const params = new URLSearchParams(location.search);
const MODE = params.get('mode') ?? 'play';
const CAPTURE = params.has('capture');
const PAPER = '#f4eddc';
const SPEED = 0.11; // px per ms
const TREATS = ['#d8434b', '#5a3fa0', '#f0a030', '#3a9a5a'];

function mulberry32(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(Number(params.get('seed') ?? 7));
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const frame = document.createElement('canvas');
frame.width = FRAME_W;
frame.height = FRAME_H;
const fctx = frame.getContext('2d');

function blit(monster, state, x, y, zoom, faceLeft) {
  fctx.clearRect(0, 0, FRAME_W, FRAME_H);
  drawMonster(fctx, monster, state);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(Math.round(x), Math.round(y));
  if (faceLeft) ctx.scale(-1, 1);
  ctx.drawImage(frame, -FRAME_W * zoom / 2, -FRAME_H * zoom, FRAME_W * zoom, FRAME_H * zoom);
  ctx.restore();
}

function drawTreat(t) {
  const x = Math.round(t.x), y = Math.round(t.y);
  ctx.fillStyle = '#2b1d14';
  ctx.fillRect(x - 6, y - 5, 12, 10);
  ctx.fillRect(x - 5, y - 6, 10, 12);
  ctx.fillStyle = t.colour;
  ctx.fillRect(x - 5, y - 4, 10, 8);
  ctx.fillRect(x - 4, y - 5, 8, 10);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(x - 3, y - 3, 2, 2);
  ctx.fillStyle = '#3a8a3a';
  ctx.fillRect(x - 1, y - 9, 3, 3);
}

function play(kit) {
  const W = canvas.width, H = canvas.height;
  let choice = randomChoice(kit, rnd);
  let monster = buildMonster(kit, choice);
  const hero = { x: W / 2, y: H / 2 + 60, faceLeft: false, state: newState(rnd), target: null };
  const keys = new Set();
  let treats = [];
  let eaten = 0;
  const spawn = () => ({ x: 60 + rnd() * (W - 120), y: 80 + rnd() * (H - 160), colour: TREATS[Math.floor(rnd() * TREATS.length)] });
  for (let i = 0; i < 8; i++) treats.push(spawn());

  addEventListener('keydown', (e) => keys.add(e.key.toLowerCase()));
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    hero.target = { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
  });
  setupPickers(kit, () => choice, (c) => {
    choice = c;
    monster = buildMonster(kit, choice);
  });

  // where the feet must stand for the mouth (40 px ahead, 70 px up) to reach the nearest treat
  function mouthGoal() {
    const near = treats.reduce((a, b) => (Math.hypot(b.x - hero.x, b.y - hero.y) < Math.hypot(a.x - hero.x, a.y - hero.y) ? b : a));
    return { x: near.x + (near.x < hero.x ? 40 : -40), y: near.y + 70, left: near.x < hero.x };
  }

  function input() {
    let dx = (keys.has('arrowright') || keys.has('d')) - (keys.has('arrowleft') || keys.has('a'));
    let dy = (keys.has('arrowdown') || keys.has('s')) - (keys.has('arrowup') || keys.has('w'));
    if (dx || dy) hero.target = null;
    const goal = hero.target ?? (CAPTURE && mouthGoal());
    if (!dx && !dy && goal) {
      const gx = goal.x - hero.x, gy = goal.y - hero.y;
      const d = Math.hypot(gx, gy);
      if (d > 4) [dx, dy] = [gx / d, gy / d];
      else hero.target = null;
    }
    const len = Math.hypot(dx, dy);
    return len ? [dx / len, dy / len] : [0, 0];
  }

  window.tick = (dt) => {
    const [dx, dy] = input();
    const moving = Boolean(dx || dy);
    hero.x = Math.max(70, Math.min(W - 70, hero.x + dx * SPEED * dt));
    hero.y = Math.max(140, Math.min(H - 10, hero.y + dy * SPEED * dt));
    if (dx) hero.faceLeft = dx < 0;
    else if (CAPTURE && !moving) hero.faceLeft = mouthGoal().left; // arrived: turn to the treat
    hero.state = advance(hero.state, dt, moving, moving ? SPEED * dt : 0);
    const mouthX = hero.x + (hero.faceLeft ? -40 : 40);
    const hit = treats.find((t) => Math.hypot(t.x - mouthX, t.y - (hero.y - 70)) < 34);
    if (hit) {
      treats = [...treats.filter((t) => t !== hit), spawn()];
      eaten += 1;
      hero.state = startChomp(hero.state);
    }
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, W, H);
    const scene = [...treats.map((t) => ({ y: t.y, draw: () => drawTreat(t) })), { y: hero.y - 60, draw: () => blit(monster, hero.state, hero.x, hero.y, 1, hero.faceLeft) }];
    scene.sort((a, b) => a.y - b.y).forEach((o) => o.draw());
    ctx.fillStyle = '#2b1d14';
    ctx.font = '16px monospace';
    ctx.fillText(`treats eaten: ${eaten}`, 12, 22);
  };
}

function lineup(kit) {
  const cols = 4, zoom = 2;
  const monsters = Array.from({ length: 8 }, (_, i) => ({
    monster: buildMonster(kit, randomChoice(kit, rnd)),
    state: newState(rnd),
    offset: i * 350,
  }));
  window.tick = (dt) => {
    ctx.fillStyle = PAPER;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    monsters.forEach((m, i) => {
      const phase = (m.state.t + m.offset) % 4000;
      const moving = phase > 1500 && phase < 3400;
      m.state = advance(m.state, dt, moving, moving ? SPEED * dt : 0);
      if (phase > 3400 && phase - dt <= 3400) m.state = startChomp(m.state);
      const x = (i % cols) * FRAME_W * zoom + FRAME_W * zoom / 2;
      const y = (Math.floor(i / cols) + 1) * FRAME_H * zoom;
      blit(m.monster, m.state, x, y, zoom, false);
    });
  };
}

function setupPickers(kit, get, set) {
  const bar = document.getElementById('bar');
  const selects = {};
  for (const [slot, s] of Object.entries({ ...kit.slots, coat: { variants: COATS.map((_, i) => String(i)) } })) {
    const label = document.createElement('label');
    label.textContent = `${slot} `;
    const sel = document.createElement('select');
    s.variants.forEach((v) => sel.append(new Option(v, v)));
    sel.onchange = () => {
      const c = get();
      set(slot === 'coat' ? { ...c, coat: Number(sel.value) } : { ...c, parts: { ...c.parts, [slot]: sel.value } });
    };
    selects[slot] = sel;
    label.append(sel);
    bar.append(label);
  }
  const sync = () => {
    const c = get();
    Object.entries(c.parts).forEach(([slot, v]) => { selects[slot].value = v; });
    selects.coat.value = String(c.coat);
  };
  const btn = document.createElement('button');
  btn.textContent = 'Random monster';
  btn.onclick = () => {
    set(randomChoice(kit, rnd));
    sync();
  };
  bar.append(btn);
  sync();
}

async function main() {
  try {
    const kit = await loadKit();
    if (MODE === 'lineup') {
      canvas.width = FRAME_W * 2 * 4;
      canvas.height = FRAME_H * 2 * 2;
      document.getElementById('bar').hidden = true;
      lineup(kit);
    } else {
      play(kit);
    }
    window.tick(0);
    if (!CAPTURE) {
      let last = performance.now();
      const loop = (now) => {
        window.tick(Math.min(50, now - last));
        last = now;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
    window.__ready = true;
  } catch (e) {
    window.__error = String(e?.stack ?? e);
    document.body.append(`Error: ${window.__error}`);
    window.__ready = true;
  }
}

main();
