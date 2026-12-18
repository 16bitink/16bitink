// InkFish autopilot for the daily bot check (dev only; injected by dev/bot/run.mjs).
//
// It reads the live Game scene each frame (its fields are plain JS at runtime,
// so the game needs no hook), steers with the mouse pointer the way a player
// does, and calls the scene's public dash() and useAbility(). Time is driven
// by game.headlessStep under the virtual clock in clock.js: nothing is drawn,
// so a level plays many times faster than real time.
//
// Steering (docs/inkfish-daily.md): the best edible thing by value ÷ distance;
// flee bigger hunters within 220 px (dash under 120 px); a 60 px berth from
// jellyfish, hooks, litter and spiky fish; chase food falls, marked fish and,
// once grown, the giant; the ability on cooldown when a hunter is near.
window.__fishbot = (() => {
  const FRAME_MS = 1000 / 60;
  const EDIBLE = 0.9;
  const DANGER = 1.1;
  const FLEE_GAP = 220;
  const DASH_GAP = 120;
  /** Room kept from a giant that's still bigger than you, px (the sea devil gulps from 250, sucks from 380). */
  const BOSS_GAP = 320;
  /** Giant modes that are a strike on its way (warnings included): dash clear of them. */
  const STRIKES = new Set(['tense', 'burst', 'open', 'suck', 'launch', 'dive', 'flare', 'lurch', 'quiver', 'lash', 'swell', 'lunge', 'aim', 'slash', 'flex', 'strike', 'frenzy', 'gape', 'gulp']);
  const BERTH = 60;
  const SURFACE_Y = 60;
  const BAD_ITEMS = new Set(['bag', 'rings', 'lure']);
  const GOOD_ITEM_VALUE = { food: 8, battery: 3, firecracker: 3, tin: 3, can: 2, duck: 2, chum: 2, glowstick: 2 };
  let SPIKY = new Set();

  const game = () => window.__game;
  const scene = () => game()?.scene?.getScene('Game');

  /** Per-run memory: the run's numbers and the bot's own state. */
  let run = null;

  function freshRun(levelIndex, seed, capS) {
    return {
      levelIndex, seed, capMs: capS * 1000, frames: 0, fleeFrames: 0, hits: [], firstStageMs: null,
      wanderDir: seed % 2 ? 1 : -1, wanderFlipAt: 0, target: null, levelId: null, wallStart: 0,
    };
  }

  /** One frame of the whole game, nothing drawn; cameras still work out their view. */
  function step() {
    const g = game();
    const t = window.__clock.advance(FRAME_MS);
    g.headlessStep(t, FRAME_MS);
    for (const s of g.scene.getScenes(true)) for (const cam of s.cameras.cameras) cam.preRender();
  }

  /** Notes every life lost and what took it, without touching the game's source. */
  function watchHits(s) {
    // The scene object lives on across restarts: wrap its methods once.
    if (s.__botWatched) return;
    s.__botWatched = true;
    const hurt = s.hurt;
    s.hurt = function (cause, by, bird) {
      const before = this.lives;
      const out = hurt.call(this, cause, by, bird);
      if (this.lives < before) run.hits.push({ cause, by: by?.species ?? bird?.kind ?? null, t: Math.round(this.elapsedMs / 100) / 10 });
      return out;
    };
    const hook = s.hookPlayer;
    s.hookPlayer = function (h, now) {
      run.hits.push({ cause: 'hooked', by: null, t: Math.round(this.elapsedMs / 100) / 10 });
      return hook.call(this, h, now);
    };
  }

  const inCover = (s, x, y) => {
    for (const c of s.covers ?? []) {
      const pt = c.patch;
      if (Math.abs(x - pt.x) < pt.half && y > s.seabed.floorAt(x) - pt.height) return true;
    }
    return false;
  };

  const isHelpless = (f) => f.state === 'dead' || f.state === 'hooked' || f.state === 'stunned' || f.state === 'tired';

  /** Pushes (rx, ry) away from a point, harder the closer it is inside `reach` (gap in px). */
  function repel(acc, dx, dy, d, gap, reach, weight) {
    if (gap >= reach) return;
    const k = ((reach - Math.max(gap, 0)) / reach) ** 2 * weight;
    acc.x -= (dx / d) * k;
    acc.y -= (dy / d) * k;
  }

  /** What to do this frame: a world point to steer at, and whether to dash or use the ability. */
  function decide(s) {
    const p = s.player;
    const P = p.sprite;
    const ps = p.size;
    const now = s.time.now;
    const level = s.level;
    const obj = level.objective;
    const grown = s.growth.complete;
    const gape = p.ability === 'gape';
    const stingProof = p.ability === 'jellyBody';
    const acc = { x: 0, y: 0 };
    let threat = null;
    let threatGap = Infinity;
    let bossStrike = false;
    let best = null;
    let bestScore = 0;
    const consider = (x, y, vx, vy, value, ref) => {
      const dx = x - P.x;
      const dy = y - P.y;
      const d = Math.hypot(dx, dy);
      let v = value;
      if (inCover(s, x, y)) v *= 0.35;
      // Keep chasing what we chose unless something clearly better comes up.
      if (run.target && ref === run.target) v *= 1.25;
      const score = v / (d + 80);
      if (score > bestScore) { bestScore = score; best = { x, y, vx, vy, d, ref }; }
    };
    const hunters = [];
    for (const f of s.fish) {
      const sp = f.sprite;
      if (!sp?.active || f.state === 'hooked') continue;
      const dx = sp.x - P.x;
      const dy = sp.y - P.y;
      const d = Math.hypot(dx, dy) || 1;
      const gap = d - f.size - ps;
      const ratio = f.size / ps;
      const edible = f.state === 'dead' || ratio < EDIBLE || (gape && ratio <= DANGER) ||
        (f.state === 'stunned' && now < f.shockedUntil && f.role !== 'boss' && ratio <= 1.3);
      const boss = f.role === 'boss';
      // A grown fish goes after the giant even when it's tucked in its weed: swimming in flushes it out.
      if (edible && (!f.tucked || (boss && grown))) {
        let value = Math.max(1, Math.round(f.size / 8));
        if (f.role === 'bounty') value += 30;
        if (boss) value = grown ? 500 : value;
        consider(sp.x, sp.y, f.vx ?? 0, f.vy ?? 0, value, f);
        continue;
      }
      // A bigger giant lurking in its weed still bursts out at you.
      if (ratio > DANGER && !isHelpless(f) && (!f.tucked || boss)) {
        hunters.push(f);
        const striking = boss && STRIKES.has(s.boss?.state?.mode);
        const angry = f.state === 'chase' || f.state === 'lunge' || striking;
        // A giant strikes (or sucks you in) from further off: give it more room.
        const reach = boss ? BOSS_GAP : FLEE_GAP;
        if (gap < reach) {
          repel(acc, dx, dy, d, gap, reach, angry ? 4 : 2.5);
          if (gap < threatGap) { threatGap = gap; threat = f; }
          if (striking) bossStrike = true;
        }
      } else if (SPIKY.has(f.species) && !edible) {
        repel(acc, dx, dy, d, gap, BERTH, 3);
      }
    }
    // Falling food (the food-fall goal), and helpful litter.
    const food = s.twist?.food?.targets ?? [];
    for (const pt of food) consider(pt.x, pt.y, 0, 40, obj.kind === 'collect' ? 25 : 2, null);
    for (const it of s.items ?? []) {
      const sp = it.sprite;
      if (!sp?.active) continue;
      const dx = sp.x - P.x;
      const dy = sp.y - P.y;
      const d = Math.hypot(dx, dy) || 1;
      if (BAD_ITEMS.has(it.kind)) repel(acc, dx, dy, d, d - 22 - ps, BERTH, 3);
      else consider(sp.x, sp.y, 0, 30, GOOD_ITEM_VALUE[it.kind] ?? 1, null);
    }
    if (!stingProof) {
      for (const j of s.jellies ?? []) {
        const dx = j.sprite.x - P.x;
        const dy = j.sprite.y - P.y;
        const d = Math.hypot(dx, dy) || 1;
        repel(acc, dx, dy, d, d - j.radius - ps, BERTH, 3);
      }
    }
    const barbs = [];
    for (const h of s.hooks ?? []) {
      if (h.load || h.phase === 'reel' || h.phase === 'arrive') continue;
      // The barb, as hookTip() places it: below and left of the eye, turned with the hook's tilt.
      const c = Math.cos(h.tilt ?? 0);
      const sn = Math.sin(h.tilt ?? 0);
      const tx = h.x + h.drift - 10 * c - 56 * sn;
      if (h.phase === 'hold') {
        const ty = h.y - 10 * sn + 56 * c;
        barbs.push({ x: tx, y: ty });
        const dx = tx - P.x;
        const dy = ty - P.y;
        const d = Math.hypot(dx, dy) || 1;
        repel(acc, dx, dy, d, d - 12 - ps, BERTH + 30, 6);
        continue;
      }
      // Warning line or dropping: the barb sweeps down the line to its depth. Get out of that column, sideways.
      const bottom = h.depth + 56;
      barbs.push({ x: tx, y: bottom });
      const side = P.x - tx;
      const gap = Math.abs(side) - 12 - ps;
      if (P.y < bottom + ps + 40 && gap < BERTH + 20) {
        const k = ((BERTH + 20 - Math.max(gap, 0)) / (BERTH + 20)) * 6;
        acc.x += (side >= 0 ? 1 : -1) * k;
      }
    }
    // Birds that could take us: stay off the surface while they're about.
    for (const b of s.flock?.birds ?? []) {
      if (b.size > ps * DANGER && P.y < SURFACE_Y + 200) {
        const dx = b.sprite.x - P.x;
        const dy = b.sprite.y - P.y;
        const d = Math.hypot(dx, dy) || 1;
        repel(acc, dx, dy, d, d - b.size - ps, 260, 2.5);
      }
    }
    // A target right beside a hunter isn't worth it.
    if (best && hunters.length) {
      for (const h of hunters) {
        const near = Math.hypot(h.sprite.x - best.x, h.sprite.y - best.y) - h.size;
        const keepOff = h.role === 'boss' ? BOSS_GAP : 70;
        if (near < keepOff && Math.hypot(h.sprite.x - P.x, h.sprite.y - P.y) < 400 + keepOff) { best = null; break; }
      }
    }
    // Nor one by a baited hook.
    if (best && barbs.some((b) => Math.hypot(b.x - best.x, b.y - best.y) < 60 + ps)) best = null;
    run.target = best?.ref ?? null;

    let vx = acc.x;
    let vy = acc.y;
    if (best) {
      // Lead a moving meal a little.
      const t = Math.min(0.6, best.d / 600);
      const tx = best.x + best.vx * t - P.x;
      const ty = best.y + best.vy * t - P.y;
      const td = Math.hypot(tx, ty) || 1;
      const pull = threat ? 0.6 : 1;
      vx += (tx / td) * pull;
      vy += (ty / td) * pull;
    } else if (!threat) {
      // Nothing worth eating in sight: cruise sideways through the middle depths,
      // where the shoal spawns, turning now and then.
      if (now > run.wanderFlipAt) {
        run.wanderFlipAt = now + 9000;
        run.wanderDir = -run.wanderDir;
      }
      vx += run.wanderDir;
      vy += Math.max(-0.7, Math.min(0.7, (level.world.height * 0.5 - P.y) / 300));
    }
    // Hidden in cover we can't eat: come out unless a hunter is close.
    if (p.hidden && (!threat || threatGap > 160) && p.ability !== 'graze') vy -= 1.5;
    const len = Math.hypot(vx, vy) || 1;
    const aim = { x: P.x + (vx / len) * 200, y: P.y + (vy / len) * 200 };

    const fleeing = threatGap < FLEE_GAP;
    // Keep the dash for getting away while a hunter (or a bigger giant) is anywhere near.
    const hunterNear = hunters.some((h) => Math.hypot(h.sprite.x - P.x, h.sprite.y - P.y) - h.size - ps < (h.role === 'boss' ? 700 : 400));
    const closing = threat && ((threat.vx ?? 0) * (P.x - threat.sprite.x) + (threat.vy ?? 0) * (P.y - threat.sprite.y)) > 0;
    let dash = false;
    if (threat && threatGap < DASH_GAP && closing) dash = true;
    else if (bossStrike) dash = true;
    else if (!threat && best && best.d - ps < 110 && best.d > ps * 1.2 && !barbs.some((b) => Math.hypot(b.x - P.x, b.y - P.y) < 260) && !hunterNear) dash = true;
    const ability = Boolean(threat && threatGap < 160 && s.activeAbility && now >= p.abilityReadyAt);
    return { aim, dash, ability, fleeing };
  }

  /** Points the mouse at a world point, through the camera (what desiredDirection reads back). */
  function pointAt(s, wx, wy) {
    const cam = s.cameras.main;
    const ptr = s.input.mousePointer ?? s.input.activePointer;
    const gx = (wx - cam.worldView.x) * cam.zoom + cam.x;
    const gy = (wy - cam.worldView.y) * cam.zoom + cam.y;
    ptr.position.set(gx, gy);
  }

  function status(s) {
    return {
      levelId: s?.level?.id ?? null,
      seconds: s ? Math.round(s.elapsedMs / 100) / 10 : 0,
      tier: s?.growth?.tier ?? 0,
      lives: s?.lives ?? 0,
      ended: Boolean(s?.ended),
    };
  }

  return {
    /** The game has booted and every chapter (the paid ones too, on an unlocked dev server) is loaded. */
    ready(minChapters) {
      const g = game();
      const chapters = g?.registry?.get('chapters');
      return Boolean(g && Array.isArray(chapters) && chapters.length >= minChapters && g.scene.getScene('Game'));
    },
    setSpiky(list) {
      SPIKY = new Set(list);
    },
    /** Level ids in play order (index = levelIndex), for the runner to look levels up. */
    levels() {
      return game().registry.get('chapters').flatMap((c) => c.levels.map((l) => l.id));
    },
    /**
     * Starts a level (0-based across every chapter) with a seed. With `levelJson`
     * (a LevelDef), plays that instead: it rides as an extra chapter for this start,
     * or, with `asDaily`, goes in the way a daily dive does (GameScene's `daily` start data).
     */
    async start(levelIndex, seed, capS, levelJson, asDaily = false) {
      const g = game();
      window.__clock.freeze();
      window.__clock.seed(seed);
      for (const sc of g.scene.getScenes(true)) {
        const key = sc.sys.settings.key;
        if (key !== 'Game') g.scene.stop(key);
      }
      let index = levelIndex;
      const chapters = g.registry.get('chapters');
      if (levelJson && !asDaily) {
        const info = chapters.find((c) => c.id === levelJson.chapter);
        if (!info) throw new Error(`No chapter ${levelJson.chapter} for the level`);
        index = chapters.reduce((n, c) => n + c.levels.length, 0);
        g.registry.set('chapters', [...chapters, { ...info, levels: [levelJson] }]);
      }
      run = freshRun(levelIndex, seed, capS);
      const wantId = levelJson?.id ?? null;
      const date = /^daily-(\d{4}-\d{2}-\d{2})/.exec(levelJson?.id ?? '')?.[1] ?? '2026-12-21';
      g.scene.start('Game', asDaily ? { daily: { date, level: levelJson, beat: null } } : { levelIndex: index });
      // Building may wait on the art cache (a promise), then restart: step and yield until it's up.
      const deadline = performance.now() + 600000;
      for (let i = 0; ; i++) {
        step();
        const s = scene();
        if (s?.built && s.player?.sprite && !s.ended && (!wantId || s.level.id === wantId) && s.elapsedMs < 200) break;
        if (i > 20000 || performance.now() > deadline) throw new Error('Level did not start');
        if (i % 10 === 9) await new Promise((r) => setTimeout(r, 0));
      }
      if (levelJson && !asDaily) g.registry.set('chapters', chapters);
      const s = scene();
      run.levelId = s.level.id;
      watchHits(s);
      return { levelId: s.level.id, name: s.level.name, parTime: s.level.parTime };
    },
    /** Plays up to `frames` frames; returns the result once the level is decided or capped. */
    play(frames) {
      const s = scene();
      for (let i = 0; i < frames; i++) {
        if (s.ended || s.elapsedMs >= run.capMs) break;
        if (!s.player.hooked) {
          const d = decide(s);
          pointAt(s, d.aim.x, d.aim.y);
          if (d.dash) s.dash();
          if (d.ability) s.useAbility();
          if (d.fleeing) run.fleeFrames += 1;
        }
        run.frames += 1;
        step();
        if (run.firstStageMs === null && s.growth.tier > 0) run.firstStageMs = s.elapsedMs;
      }
      if (!s.ended && s.elapsedMs < run.capMs) return { done: false, ...status(s) };
      const won = s.ended && !s.death;
      const seconds = s.elapsedMs / 1000;
      return {
        done: true,
        ...status(s),
        won,
        seconds: Math.round(seconds * 10) / 10,
        cause: won ? null : s.ended ? s.death?.cause ?? 'unknown' : 'cap',
        killer: s.death?.killer ?? s.death?.bird ?? null,
        meals: s.meals,
        mealsPerMin: seconds > 0 ? Math.round((s.meals / seconds) * 600) / 10 : 0,
        fleeShare: run.frames ? Math.round((run.fleeFrames / run.frames) * 1000) / 1000 : 0,
        firstStageS: run.firstStageMs === null ? null : Math.round(run.firstStageMs / 100) / 10,
        hits: run.hits,
        stages: s.level.playerSizes.length,
        tierReached: s.growth.tier,
        progress: s.growth.points,
        goal: s.level.tiers[s.level.tiers.length - 1],
        objective: s.level.objective.kind,
        timeLimit: s.level.modifiers.timeLimit ?? null,
      };
    },
  };
})();
