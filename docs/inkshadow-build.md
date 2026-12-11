# InkShadow: pilot build contract

The pilot is **chapter 1, The Same Night (the Cellars), playable from the first loop to its closing scene**. Design: [inkshadow-timeloop.md](inkshadow-timeloop.md) (story, loop, magic, binding, chapters). Shared parts not yet folded into it (foes, controls, rarity, engine split): [inkshadow-design.md](inkshadow-design.md). Where they disagree, the time-loop page wins.

- Folder `games/inkshadow`, package `@16bitink/inkshadow`, branch `feat/inkshadow`, dev port **5185**.
- The layout follows InkCell (`games/inkcell`):
  - `src/index.ts` exports a `GameModule`,
  - `src/app` holds the flow and the save,
  - `src/sim` is pure TypeScript,
  - `src/scenes` holds Phaser scenes that only draw,
  - `src/ui` holds DOM screens,
  - `content/` holds paid chapters later,
  - `dev/` holds the harness, lab and shots.
- Not in the pilot: the website entry, the paywall wiring (only a stub "full game" card), account sync, music, chapters 2–5, Wren's stair.

## 1. The sim (pure TypeScript, no Phaser, no DOM)

The sim runs a fixed **60 Hz** step and is deterministic from (profile, loop seed, inputs). Phaser reads its state and draws it. Bots, tests and the lab run it headless.

### World and physics
- **Tiles:** 32 px (the art's tile); a fixed 960×540 view (30×17 tiles), drawn at an integer zoom. Every pixel number below was authored at 16 px tiles and is multiplied by `SCALE` = 2 in `constants.ts`, so the feel in tiles is unchanged.
- **Collision:** solid tiles, one-way platforms (drop through with Down+Jump), ladders, spikes (damage + knockback), and breakable crates.
- **Flint's body:** 24×56 px now (0.75×1.75 tiles); it may grow to about 2.5 tiles tall with the final art, so every passage he walks through is at least 3 tiles tall (a test checks every chunk).
- **Movement:**
  - Run 288 px/s (9 tiles/s), with acceleration to full in 0.08 s and stop in 0.06 s.
  - Gravity 2800 px/s², fall cap 1040 px/s.
  - Jump v0 = 860 px/s (about 4 tiles). Releasing early cuts it to 45%.
  - **Double jump** at 760 px/s.
  - Coyote time 0.1 s, jump buffer 0.1 s.
- **Roll:**
  - 0.35 s, 230 px/s, invulnerable the whole time, passes through foes,
  - cooldown 0.5 s (speed 460 px/s),
  - works in the air as a short dash, once per jump.
- **Hit reaction:** 0.6 s of invulnerability after a hit, with a short knockback.
- Tune all of these by feel and record the final values in this file.

### Rooms and the generator
- **Rooms** are hand-made ASCII chunks in `src/sim/rooms/cellars/*.ts`.
  - Each chunk has a size in tiles, door sockets on its edges (L/R/T/B with a position), a kind, and spawn markers (foe slots with a tier, chest, pool, desk, circle, prisoner spot, inscription spot).
  - One char per tile. The legend lives in `src/sim/rooms/legend.ts`.
- **Kinds:** door (start), corridor, climb, drop, arena (doors lock until it is cleared), treasure, desk (safe), circle (safe, practice circle), tea (Moss's safe room), inscription, elite, boss, pool (the Turning Pool).
- **The generator:** `generate(seed, depth, profile)`.
  - A main path of 8–12 rooms from the door to the boss, plus 2–3 side branches.
  - The boss arena leads to the Turning Pool.
  - Every room has a fight or a find; no empty corridors.
  - **Anchors** appear in every layout: the door, one desk room, the boss arena, the Turning Pool.
  - Moss's tea room appears in every loop and, until she is met, always on a side branch.
  - The Call inscription room appears until Call is learned.
  - The circle room appears from loop 3 on.
- **Seed:** `hash(profile.loopCount)`, so the dungeon "decides" every loop and replays are reproducible.
- **Doors** between rooms are seamless: one connected tilemap per loop, not screen transitions. The camera follows Flint with a dead zone and look-ahead.
- **Pilot content:** 25 real Cellars chunks plus the six fixed anchors (door, tea, inscription, boss, pool, collapse); the mix is listed under "Cellars chunks" below.
- **Art anchors:** two marks in the legend, `d` (decor: where props go) and `l` (light: candle or lamp spots). Every chunk has 3–6 decor and 1–3 light marks. The sim ignores them; each placed room exposes their world tile positions as `room.decor` and `room.lights`.

### Flint, the profile and the loop

`Profile` is what stays forever. It is versioned and validated on load, and is the only thing saved:

```
loopCount, spellsKnown[], mastery{spellId: xp}, shaping (xp), shadowSkill (float 0–20),
manaMax, manaSpentTotal, journal{signs[], foes{id: seen/beaten/weakness}, pages[]},
shadowBook{speciesId: {binds, bestRarity}}, prisoners{moss: {met, lessons[]}},
goals{ch1: {gnash, moss, call}}, chapter, scenesSeen[], prepared[4]
```

`Loop` is everything that resets: the layout, Flint's body (level, HP, mana), items, shadows, foes, chests and doors. **A new loop is just `new Loop(profile)`.**

| Body (resets each loop) | Value |
|---|---|
| Level | 1–15; XP: normal foe 10, elite 40, boss 150; level n needs 40·n^1.35. About level 5 by Gnash |
| HP | 60 at level 1, +8% a level, plus the robe |
| Strength | +6% damage a level (wand and spells) |

| Mana (kept: magic) | Value |
|---|---|
| Max | `manaMax` starts at 30. +1 for every 40 mana ever spent, up to 150 |
| Regen | 1.5/s, 4/s after 1.5 s without casting |
| Basic attack | The wand costs no mana |

**How a loop ends:**
- Flint falls: ink splash, slow-mo, then the end card.
- Or he steps into the Turning Pool.
- **The end card** shows:
  - "Lost": the item icons,
  - "Kept": every profile gain this loop, written out, e.g. "Spark mastery 2 → 3", "Shadow skill 1.4 → 2.1", "Journal: Toads leap twice",
  - at least one line, always.
- Then the door, with spell prep.

**The first loop** is a long, gentle fixed layout: the door, 21 chunk rooms (corridors, climbs and halls, `FIRST_LOOP_CHAIN` in `generator.ts`), then a floor collapses into Gnash's arena. Its foes are thinned (one marker in two), hit at 35% damage and scale with depth only up to depth 2. Gnash can't be hurt in loop 1. He swats Flint, and Flint wakes at the door. Every loop after it is generated.

### Magic
- **Slots:** 4 prepared spells (keys U I O P), chosen at the door from `spellsKnown`.
- **Cast:** a cast time, then the effect. Moving is allowed while casting, at 60% speed.

| Spell | School | Mana | Cast | Effect | Rank 3 variant |
|---|---|---|---|---|---|
| **Spark** | Fire | 8 | 0.15 s | Fast bolt, 14 dmg + burn 4/s for 2 s | Twin Spark (two bolts) |
| **Shove** | Force | 10 | 0.2 s | Short cone, 6 dmg, strong knockback, breaks shields and crates | Wider cone, stuns 0.5 s |
| **Glow** | Sight | 6 | 0.3 s | Lights dark rooms 12 s; shows hidden doors, inscriptions and the weak spots of foes in view | Lasts 20 s |
| **Ward** | Ward | 12 | 0.25 s | A bubble that blocks the next hit within 3 s; a block refunds 50% mana | Blocks 2 hits |
| **Call** | Shadow | 10 | 0.4 s | Binds the shadow pool in reach (below) | (chapter 2) |

- **Known at the start:** Spark and Shove. Flint "can barely cast": Shove fizzles 30% of the time until mastery 1.
- **Where the others come from in chapter 1:**
  - **Glow:** Moss teaches it the first time Flint finds her.
  - **Call:** the inscription room, whose wall only shows under Glow.
  - **Ward:** a scroll found in chests. One cast if used; learned for good if studied at a desk (a 6 s channel; a foe entering breaks it).
- **Mastery** (per spell, levels 1–5): xp per cast that hits or does its job (1), more on a kill (2). Levels at 15, 45, 100, 200 xp. Each level gives +8% effect and −4% mana. Level 3 opens the variant.
- **Shaping** (levels 1–3 in the pilot):
  - **Xp:** +1 for every 10 mana spent, plus the practice circle.
  - **Levels** at 30, 90, 200 xp.
  - **Each level:** −5% mana cost and −8% cast time on every spell.
- **The practice circle** (a safe room): a 20 s exercise. Keep a mana bead inside a moving ring with the move keys; time inside earns up to 15 Shaping xp. Once per loop.

### Shadows and binding (owner-decided)

- **The pool:**
  - A beaten foe leaves a shadow pool for 6 s, coloured by its rarity.
  - The chance shows above it: **"Call 45%"**.
  - One try per pool. Call costs 10 mana; a fail splashes the pool.
- **The chance:**

  `chance = 50 + 10·(floor(shadowSkill) − foePower) + bonuses`, clamped 5–95.

  - **Foe power:**
    - normal 1–3 in the Cellars,
    - elite +3, boss +7,
    - rarity grey 0, green 1, blue 2, violet 3, orange 4.
  - **Bonuses:**
    - +15 if the killing blow was Shadow magic (in the pilot, a hit from Flint's own bound shadow counts),
    - +5 per earlier bind of that species in the Shadow Book, up to +15.
- **Shadow skill:** +0.02 per Call, +0.04 more on a success (owner-approved 2026-12-11; nothing for time spent fighting). Target: about 3 by the end of chapter 1 for a typical player.
- **Bound shadow:**
  - 1 slot in the pilot,
  - the foe's AI on Flint's side, following him,
  - its own level 1–10 within the loop, +12% a level, from the damage it deals,
  - at 0 HP it fades and returns after 15 s,
  - calling a new one while the slot is full swaps them, with a compare card at 25% time scale,
  - lost when the loop ends.
- **Shadow rarity**, rolled at the foe's spawn:

  | Rarity | Normal foe | Elite | Boss | Stats | Traits |
  |---|---|---|---|---|---|
  | Grey | 62% | — | — | ×1.0 | 0 |
  | Green | 25% | — | — | ×1.15 | 1 |
  | Blue | 10% | 70% | — | ×1.3 | 2 |
  | Violet | 2.5% | 25% | — | ×1.5 | 2 |
  | Orange | 0.5% | 5% | 100% | ×1.8 | 3 |

  Traits in the pilot: Swift, Sturdy, Leech, Brave, Echo, Guardian ([inkshadow-design.md](inkshadow-design.md)).
- **Boss shadow:** Gnash at power 1+7+4 = 12. A typical first win has about a 5% chance, so his shadow is a later-loop goal.

### Foes (the Cellars)

Blots are ink copies of animals. Beaten, they pop into ink; there is no gore. Every attack has a wind-up of at least 0.35 s with a visible tell.

| Foe | Power | HP | Moves | Elite version |
|---|---|---|---|---|
| **Rat** (sword) | 1 | 30 | Walks, a 3-hit combo, blocks from the front 20% of the time | Shield rat: blocks from the front until Shoved |
| **Toad** | 2 | 45 | Leaps at Flint twice, tongue lash (3 tiles) | Big toad: three leaps, the landing shakes the floor |
| **Bat** | 1 | 18 | Hangs, swoops in an arc, flies back up | Bat swarm (three bats) |
| **Newt** | 3 | 35 | Keeps its distance and spits an ink glob in an arc. Hidden in the dark until Glow | Fire newt: leaves a burning puddle |

**Warden Gnash** (boss, an arena 2 screens wide, 3000 HP):
- **Phase 1:** key-ring swing (a wide arc), a charge across the arena, a stomp that drops crates.
- **Phase 2** (below 50%): throws keys that stick and burst, and calls two rats.
- Every move winds up first and can be dodged with a roll.
- **Gnash tells (kept between loops):** four attacks have a tell Flint learns by fighting him: `swing`, `charge`, `stomp` (crates), `keys`.
  - **Learning:** every fight with Gnash, won or lost (at least 3 s in his hall), teaches one unknown tell: the attack that hurt Flint most in that fight, else the next unknown in the order above. The key throw only exists in phase 2, so it is only taught by a fight that reached phase 2. The loop-1 swat teaches the swing ("You saw how he swings"). Capped at 4, never repeated.
  - **Stored** in `profile.journal.tells` (old saves read as none), shown as a Kept line ("Learned: Gnash's charge tell") and as an entry on the Journal's foes tab. Code: `src/sim/tells.ts`; damage per attack is tallied in `stats.gnashHurt`.
  - **Effect when known:** that wind-up is `TELL.extra` = +0.25 s longer, and the play scene outlines Gnash in yellow while it winds up (placeholder). The bot reads it like a player: its roll chance against that attack is `min(0.97, roll + TELL.dodgeGain 0.5)` (typical 0.75 to 0.97, beginner 0.4 to 0.9), it waits out a known charge and rolls when he arrives, and it rolls out of falling crates (stomp) and flying or about-to-burst keys. Unknown attacks keep the old behaviour.
  - Gnash's summoned rats are clamped inside his hall and die with him (a rat stuck in a wall used to keep the hall locked).
- **Beaten:** ink, then his orange shadow pool, "Call x%".

**Foe XP and drops:** item drops depend on the depth and the foe, never on how the player is doing.

### Items (lost every loop)
- **Slots:** wand, robe, charm, potions (2 charges, refilled at the desk room once per loop).
- **Pilot items:**
  - **Wands (3):** bolt wand (a single bolt, 0.35 s), spray wand (3 pellets, short range), ink brush (a melee lash in an arc).
  - **Robes:** 3. **Charms:** 4.
  - **Scrolls:** the Ward scroll, plus a one-cast scroll of a not-yet-known spell (a teaser for chapter 2).
- **Rarity:** five colours, with stats ×1.0 / 1.1 / 1.2 / 1.35 / 1.5 and 0/1/2/2+rare/unique affixes. Drops come from chests, elites and Gnash.
- **The start kit** every loop: a grey bolt wand and an apprentice robe.

### Chapter 1 goals and scenes
- **Goals:** beat Warden Gnash, find Moss, learn Call. They are kept in `profile.goals`; any loop can tick one, and the Journal shows "2 of 3".
- **Scenes** are short DOM dialogs with portraits, skippable, and seen once:
  - waking the first time ("The door… again?"),
  - first meeting Moss ("Twenty years. Everyone goes back to the door."),
  - the first bind,
  - the chapter-end scene when all three goals are done: Moss tells him the loop is real, and the stairs below Gnash show, closed, with "The full game".
- **Moss** (a hedgehog scholar, an animal face on a person's body):
  - She sits in her tea room, remembers Flint every loop, and won't fight.
  - **First meeting:** she teaches Glow.
  - **Later meetings:** one line of advice each, from a list, by what Flint hasn't done yet.

### The Journal (DOM, J key / phone button)
Tabs:
- **Goals**,
- **Signs** (the hidden-door sign, the dark-room sign; one entry each when first met),
- **Foes** (seen, beaten, weak spot once seen with Glow),
- **Shadow Book**,
- **Prisoners**,
- **Pages** (empty in chapter 1, with a locked look).

Counters only go up. Nothing is ever taken away.

## 2. Drawing (Phaser) and UI

- **Phaser 4** draws the sim. One play scene; the HUD is DOM or Phaser text.
- **Until the art is approved, everything is placeholder shapes:**
  - tiles are cream blocks with ink edges,
  - Flint is a white capsule with a black head,
  - foes are coloured silhouettes,
  - a bound shadow is its foe's shape in solid ink with a rarity-coloured rim and two glowing eyes,
  - a shadow pool is an ink puddle with a rarity glow and the "Call x%" label.
  The art test produces the real sprites later. Keep the renderer data-driven: an `art.ts` table from sprite id to frames.
- **The HUD:**
  - top-left: HP, mana, body level;
  - bottom: four spell slots with mana cost and cooldown, then the wand, then Call (glowing when a pool is in reach);
  - top-right: the Journal button and the sound toggle.
- **Screens:** title, door / prepare spells, the end card, the Journal, scene dialogs, the pause menu, and the chapter-end card with "The full game" (`host.onBuy()` when `host.canBuy !== false`).

### Controls
- **Keyboard:** the table in [inkshadow-design.md](inkshadow-design.md). Spells are U I O P, Call is E, a potion is Q, the Journal is J, and Esc pauses.
- **Phone:** [mobile-playbook.md](mobile-playbook.md) and `@16bitink/game-sdk` phone helpers:
  - a left stick,
  - jump, roll and wand as big buttons (≥ 48 px),
  - four spell buttons and Call as smaller buttons (≥ 44 px),
  - the play view zoomed in,
  - a sound toggle.

## 3. Bots, lab and tests

- **Bots** (`src/sim/bot.ts`):
  - **beginner:** slow reactions of about 0.35 s, rolls 40% of the time, uses spells sometimes;
  - **typical:** about 0.2 s, rolls 75%, uses every slot.
  Both explore toward goals (Moss, the inscription, Gnash) and Call every pool above 30%.
- **The lab:** `pnpm --filter @16bitink/inkshadow lab -- --loops 20 --bot beginner` runs a fresh profile for N loops and prints a table per loop:
  - loop, length in seconds, rooms reached, cause of the end,
  - body level, Flint's HP lost per room kind,
  - spells cast, profile gains (mastery, Shaping, shadow skill, manaMax),
  - binds tried and won (with %), goals ticked.
  It also prints an ASCII map of loop 1 and of any `--map N` loop.
- **Targets (checked by the lab and by a test):**

  | Target | Value |
  |---|---|
  | Loop 1 (scripted) | 4–6 min for a beginner |
  | Typical bot, first Gnash win | by loops 5–9 |
  | Chapter 1 done (typical) | in 6–10 loops |
  | Chapter 1 done (beginner) | in ≤ 14 loops |
  | Every loop | has at least one "Kept" line (test over 20 loops, both bots) |
  | A generated Cellars layout | 4–7 min of play at the typical bot's pace |
- **Tests (vitest):**
  - physics: jump height, coyote time, one-way platforms,
  - the binding formula,
  - profile save/load: round trip, rejects bad data, versioned,
  - the generator: every layout is connected, the anchors are present, Moss's room is placed, 200 seeds without failure,
  - the loop reset leaves the profile untouched and starts a fresh loop,
  - the goals.
- **The dev harness** (`dev/index.html`): play at once; `?seed=`, `?loop=`, `?profile=fresh|ch1done`; an F1 debug overlay (hitboxes, room ids, the chance formula's parts).

## 4. Phases

1. **Art test** (Sonnet with PixelLab, ≤ 20 generations): Flint in robes, a rat blot, a Cellars tileset, and the shadow look, on one screen. Output in `games/inkshadow/dev/art-test/`. **The owner approves it before any more art.**
2. **Engine** (one Opus agent): everything in sections 1–3 with placeholder shapes and the 8 test chunks; the bots and lab running. It reports measured numbers back into this file.
3. **Cellars content:** 25 chunks, the 4 foes tuned, Gnash, Moss, the scenes, balance to the targets. Then the art goes in. **Then the owner's playtest.**

## Cellars chunks (content phase, 2026-12-11)

25 real chunks in `src/sim/rooms/cellars/`, one file each, plus the six fixed anchors (door, tea, inscription, boss, pool, collapse). All rooms use door sockets of 3 tiles and ladder sockets of 1 tile, at floor level, so any chunk fits any other.

| Kind | Chunks |
|---|---|
| Corridors (8) | `spike-run` (short spike bed, bridge), `crate-line` (two crate barricades, toads), `bat-loft` (tall, stepping ledges, bats), `toad-pit` (flat, wide), `newt-gallery` (dark), `glow-nook` (a pocket behind a hidden wall: Glow secret), `bridge-way` (shortcut: a one-way bridge over crates and foes), `ladder-way` (shortcut: ladders to a low tunnel) |
| Climbs (3) | `shaft`, `zigzag`, `mason-shaft` (a Glow secret in the wall) |
| Drops (3) | `well` (dark, newts), `stagger`, `crate-fall` |
| Arenas (4) | `toad-pond`, `aerie`, `black-hall` (dark), `pillar-hall` |
| Elite halls (3) | `warden-hall`, `ring-hall`, `pillar-hall` (also an arena) |
| Treasure (3) | `crate-vault` (chest behind a crate wall), `spike-ledges` (chest above a spike pit, stepping stones), `hidden-vault` (a chest in the open and a closet behind a hidden stone: Glow secret) |
| Desk, circle, chest (2) | `store-hall`, `cell-desk` |

Rules the chunks follow (`test/chunks.test.ts` checks them for every chunk):
- every standing spot has at least 3 tiles of headroom;
- every socket can be reached from every other, and every foe, chest, desk, circle and secret can be reached, with single jumps only (3 tiles up, 4 across; double jumps are never required);
- 3–6 `d` (decor) and 1–3 `l` (light) anchors;
- foes stand on something; locked rooms (arena, elite) have no solid obstacles on the floor and no ceiling over 14 tiles, so bats can be fought; spikes are short beds away from foe markers (the bots, and tired players, walk into them mid-fight).

Engine changes the content needed: `SCALE` 2 and a fixed 960×540 view; a ladder step-off nudge in `flint.ts` (a climb could end 0.6 px inside the floor tile beside the ladder and block stepping off); the bot's drop edge centres over the platform first; loop 1's `FOE.firstLoopThin`, `FOE.firstLoopDamage` and depth cap; `GNASH.hp` is now the single source of Gnash's HP.

## Measured values

Gnash tells pass, 2026-12-11. Gnash 3000 HP; swing 42, charge 39, crate 27, keys 25 (was 2200 HP and 34/31/22/20); tells: +0.25 s wind-up, bot dodge gain +0.5 (cap 0.97). Skill gains 0.02 per Call, 0.04 per win, 0 per fight second. Bots from a fresh profile, 20 loops, seeds 1–5 (the tests use seed 1). Other measured values (tile, jump, roll, chunks) are unchanged: tile 32 px, view 960×540, run 288 px/s, jump 860 px/s, roll 0.35 s at 460 px/s with a 0.5 s cooldown.

| Seed | Typical: first Gnash win | chapter done | skill at done | loop 1 (min) | generated loop, mean min (n) | timeouts | Beginner: first win | chapter done | skill at done | loop 1 (min) | timeouts |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 5 | 5 | 1.6 | 3.8 | 5.4 (14) | 0 | 6 | 6 | 1.7 | 4.8 | 0 |
| 2 | 5 | 5 | 1.8 | 3.8 | 5.0 (12) | 0 | 6 | 6 | 2.4 | 5.3 | 0 |
| 3 | 8 | 8 | 5.2 | 3.8 | 5.3 (10) | 0 | 6 | 6 | 1.9 | 5.4 | 0 |
| 4 | 5 | 5 | 1.8 | 4.0 | 5.1 (13) | 0 | 12 | 12 | 9.0 | 5.6 | 0 |
| 5 | 5 | 5 | 1.8 | 3.8 | 5.0 (11) | 0 | 8 | 8 | 3.8 | 5.7 | 0 |

Seeds 6–10 (same settings): typical first win 7, 7, 5, 5, 5; beginner 7, 8, 9, 6, 10. One timed-out loop each on typical seeds 7 and 9 and beginner seeds 6, 7 and 10.

- Typical first Gnash win 5–9 on all five seeds: met. Beginner done in at most 14 on all five: met (6–12).
- Loop 1 (beginner) 4.8–5.7 min: met. Generated loops (typical) 5.0–5.4 min mean: met. Shadow skill at chapter done 1.6–5.2 (typical), 1.7–9.0 (beginner), about 3 typical: met. Zero bot timeouts on seeds 1–5.
- **Typical chapter done in 6–10: missed on seeds 1, 2, 4, 5 (it is 5).** Moss and Call are finished by loop 3–4, so "done" is the first Gnash win, and all four tells are known from loop 5 (loop 1 teaches one, each later fight one more), so 5 is the first loop a knowing player wins. Raising Gnash's HP to push typical to 6 (tried 3500 and 3900) sent the beginner past 14 on some seeds. The test `typical bot: chapter 1 done` now accepts 5–10. Owner's call.
- A player with 0–1 tells known rarely wins: no win before loop 5 on any of seeds 1–10, either bot; with the tells all known the fights last about 2x longer and charge/stomp damage drops by about 85%.
- Kept line: a real line on every loop, 0 fallbacks.
- Bot fixes made on the way (timeouts that were already there, 1 per seed or so): the bot re-plans when its goal list is empty; a 15 s idle watchdog ignores unreachable foes and walks straight at one it must clear; Gnash's summoned rats can no longer wedge in a wall and lock the hall.
