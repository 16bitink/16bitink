# InkCell level kit

For agents writing levels. You should not need to read `src/sim`. Worked examples: `games/inkcell/src/level/ch1/l01.ts` (eat), `l02` (hunters), `l03` (ring by growing), `l04` (divide), `l05` (rain), `l06` (a carried ring drops → Divide → wear it), `l07` (Blob + whip), `l08` (everything), `l09` (weeds), `l10` (boss). Format: `src/level/types.ts`. Register a level in `src/level/ch1/index.ts` (`CH1_BUILT`); `CH1_LEVELS[n-1]` is level n.

## Format (short example)

```ts
export const L05: LevelDef = {
  id: 'ch1-5', number: 5, chapter: 1, name: 'Raindrops', intro: 'One line for the level card.',
  goal: { kind: 'grow', step: 3, text: 'Grow three steps' },
  startStep: 0,
  divide: { meals: 10 },                    // omit = no Divide button this level
  expects: ['jaws'],                         // parts the player owns by now (lab/bots add them)
  twists: [{ kind: 'rain', every: 15, strength: 5, pollen: 3 }],
  steps: [                                   // 2..7 steps; the LAST is the final size (reached = growth stops)
    { drop: 220, grow: 34, plants: 48, plantRespawn: 3,
      populations: [{ species: 'bacterium', count: 10, flock: true }, { species: 'nipper', count: 2, chase: 3, respawn: 12 }],
      rings: [{ part: 'spike', tier: 1, carrier: 'puffball' }] },   // or { part, tier, at: { x, y } } loose
    { drop: 320, grow: 40, plants: 38, populations: [/* rises from 'below' when you grow */] },
  ],
};
```

- Weeds (LevelDef `weeds`): `[{ points: [{x, y}, …], r }]`, up to 24 polylines of 2-16 points, half thickness `r` 2-120 wu, for the whole level (world units, so they look thinner as you grow). Solid for every cell and bead: things slide along them. Beads, cells and respawns spawn clear of them. The validator refuses a weed within `r` + 3 player radii of the drop centre (the start).
- Goals: `eat {count, food: plant|pollen|any}`, `grow {step}` (absolute step index), `ring {part}`, `pop {species, count}` (pops and swallows by the player), `divide {count}`, `hasPart {part}`, `survive {seconds}`, `boss`, `all {goals: [...]}` (1-4, not nested). Always give `text`.
- Population fields: `behaviour` (default per species), `tier` (default = its step), `scale` (0.8..1.25), `speed` (× measured), `chase` (s, hunters), `flock`, `respawn` (s, default 8, 0 = never; only while it is the current step).
- Step k's population exists from step k-1 on as `'below'` (blurred, no contact) and rises into focus in 1.2 s when you grow into it. Older populations stay; those under 0.6× your radius go `'fading'` (harmless, any mouth swallows them) and leave after 25 s (ring carriers stay).
- `validateLevel(raw)` checks everything; the lab refuses invalid levels.
- In a level with `divide`, taking a ring lights the Divide button at once (so the editor can add the new part). `divide: { meals: 200 }` = only rings light it (L6, L7, L9).

## Scale and the player

World units (wu). Your radius at step k = 10 × 1.6^k (10, 16, 25.6, 41, 65.5). Camera `viewRadius` = 9 × radius × eyespot view (Speck 1.16: ~105 wu at step 0). A population of tier t has radius = species size × 10 × 1.6^t × scale.

Speck: speed 23.3 wu/s (×1.6 per step), turn 4.6 rad/s, 3 hearts, filter mouth. Sharp turns slow a cell (speed × 0.35..1). Lives 3; a lost life respawns at the safest spot of the current step with growth reset. Hurt invulnerability 1.2 s (2.5 after respawn, 1.5 after a grow). Each meal heals 0.1 heart.

## Species (tier 0; multiply r and speeds by 1.6 per tier)

| Species | r wu | hp | default | wander wu/s | rush wu/s | sight wu | hurts you |
|---|---|---|---|---|---|---|---|
| bacterium | 3.5 | 1 | drift | 1.5 (0.06× you) | 2.5 | 14 | no; a snack (2 meals) |
| grazer | 10 | 2 | graze | 8.0 (0.34×) | 12.6 (0.54×) | 70 | no; eats plant beads |
| nipper | 11 | 2 | hunt | 10.8 (0.46×) | 18.6 (0.80×) | 88 | jaws bite 1 heart |
| puffball | 15 | 3 | defend | 4.1 (0.18×) | 10.3 (0.44×) | 75 | 6 spike tips, 1 heart each touch |
| blob | 30 | 6 | engulf | 7.7 (0.33×) | 14.1 (0.60×) | 120 | jaws bite 1.5 |

Measure again with `lab -- --species` after any catalogue change.

## Behaviours

- **drift**: random wander, edge-avoiding; `flock` blends headings with neighbours.
- **graze**: swims to the nearest plant bead in sight and eats it (they compete with you); flees a player ≥1.3× its radius within 4 radii.
- **hunt**: chases you when you are in sight and ≤1.12× its radius; gives up after `chase` s (default 4) and rests 3 s; after a bite it backs off 3 s. Flees you once you are ≥1.3× its radius. Leads its target a little.
- **defend**: drifts; spikes do the work; flees 2 s when hurt.
- **engulf**: slow; chases anything (you or cells) under 0.6× its radius in sight and swallows cells; bites you.
- **Food chain** (owner, 2026-11-30; `FOOD_CHAIN` in constants, src/sim/prey.ts): every hunter with a biting mouth (jaws or sucker: nipper, stalker, darter, frost, copepod, any `circle` pack) also hunts other cells it sees that are no bigger than **0.9×** its radius. Never its own species, a boss, a sister or lost Euglena (the old friend rules stand), a first-level killer (`errand`), a carrier whose ring names a `killer`, a Volvox or a cell not fully in focus (below or fading: contacts only pair cells that are 'in'). Target = the nearest candidate, with your (and the colony's) distance counted **× 0.8**, so you stay its first choice; spiky cells count × 1.6 farther (a poor meal: their spikes sting the biter). Same chase / rest cycle as on you (your flee and chase rules are unchanged; stalkers and darters still ignore sisters). On contact the hunter's mouth uses your swallow rule (`swallowsWhole`: < 0.6 any mouth, < 0.85 jaws/sucker) and backs off a moment after a swallow; prey between 0.85 and 0.9 is bitten (1, 0.6 s cooldown, knockback) until it pops into protein beads you can scavenge. Nothing counts for you (pops, eat goals). A carrier killed this way drops its mutation as usual; eaten members respawn by their population's `respawn`, carriers don't. In practice: same-tier cells are mostly safe (a nipper is 1.1× a grazer: 0.91), the step below is lunch.
- **Shelled cells** (owner, 2026-11-30; `SHELL`, src/sim/shell.ts): a non-hunter wearing plates (the Foram) turns a plate toward the nearest threat it sees: you or a sister when you could hurt it (you bite, sting or could swallow it), or a food-chain hunter coming for it. It turns no faster than **0.7 rad/s** (circle it, or wait until a hunter distracts it, to reach the soft side), holds still and backs off at 0.25 radii/s once the threat is within 2.2× your two radii. A threat that would swallow it whole is not met with the shell: it runs. Nothing about: it grazes.

## Eating and contact rules

- Mouth arcs come from the design's hit areas. Filter: plant beads (+ snacks). Jaws: protein beads, bite bigger cells (1 heart, 0.6 s cooldown). Sucker: everything, drains.
- Size rule (other radius ÷ yours): < 0.6 any mouth swallows whole; < 0.85 jaws/sucker swallow; bigger is bitten. You are never swallowed (bitten instead).
- Spikes hurt whatever touches the tip (and knock it back); plates cut damage from their side (t1 30%).
- Popped cells burst into 2-6 protein beads (30 s life) and drop their ring. A swallowed carrier drops it too (owner, 2026-11-30: a mutation is a drop, never a silent pickup): it bursts out (`ringDrop` event), flies ~1.5 player radii and can be taken after 0.45 s (`RING_DROP`).
- Meals: plant 1, protein 1, swallowed cell 2, pollen 4. DNA: plant 1, protein 2, pollen 8, cell 3 + size bonus, Whirly 25. A bead takes ~0.33 s to eat with a tier-1 mouth, a pollen grain ~0.75 s.
- Pollen (rain only): radius 0.55 player radii, any mouth eats it, stays 45 s.

## Twists and boss

- **rain** `{every, strength, pollen?}` (sim/rain.ts, numbers in constants `RAIN`): a raindrop (~2 mm, far bigger than the screen) lands off screen every `every × (0.8..1.2)` s, never two at once (each waits for the last crest to leave + 3 s). The first comes ~0.25-0.45 × `every` in. Per drop:
  - **telegraph** 1.5 s: a soft shadow grows over the impact side of the screen, a low rumble, an ink arrow (with a raindrop) at that edge. `SimView.rain` phase `warn`.
  - **crest**: an arc of a circle centred 6 view radii away (nearly straight on screen) enters just off screen (or at the drop's edge if nearer) and sweeps the whole drop at 10 player radii/s (~2 s across a desktop screen). Inside its 3.2-radii trailing band everything takes a push of `strength` player radii/s along its travel (passive things end ~2.5 radii further at strength 5; Speck swimming into it at 2.3 radii/s nearly holds). Cells up to 1.25 × your radius tumble 1.8 s (spinning, stunned: no bites, spikes off); a tumbling hunter rests 1 s more before it hunts again.
  - **pollen** (default 3): grains ride the crest in from off screen and are let go at points on the screen (within half its extent round you), then drift on in the wake.
  - `strength` 3 = you can just hold, 5 = strong. `every` 12-18 reads as a rhythm.
- **whirly** `{step, hp, scale, x, y, pull: {reach, strength}, cycle: {idle, pull, tired}}`: 'below' until `step`, rises at (x, y), drifts back home. idle: turns its crown (front) towards you at 0.9 rad/s. pulling: holds its aim; a cone (±60°) ahead of the crown out to `reach` × its radius drags everything in at up to `strength` player radii/s; touching the crown costs a heart and throws you off; it eats food and small cells. tired: no turning; the foot (back) takes jaws bites (1), spike stings, other mouths nibble (0.5), one hit per 0.6 s. Its body is solid.

## Lab

```
pnpm --filter @16bitink/inkcell lab -- 3                      # level 3, 10 seeds, beginner bot, per-seed lines + ASCII snapshots
pnpm --filter @16bitink/inkcell lab -- 10 --seeds 20 --quiet  # just the audit line
pnpm --filter @16bitink/inkcell lab -- 4 --bot novice
pnpm --filter @16bitink/inkcell lab -- --file src/level/ch1/l05.ts   # a draft not yet registered
pnpm --filter @16bitink/inkcell lab -- --species
pnpm --filter @16bitink/inkcell lab -- 5 --seeds 20 --quiet --notwist  # the same level without its twists (an eat-pollen goal part is dropped)
```

Audit: win share, median time (min-max), deaths, hearts lost per run by cause (`bite:nipper`, `sting:puffball`, `crown:whirly`), meals, DNA, steps reached. Snapshot: `@` you, `o` plant, `*` protein, `R` ring/carrier, `b g N P B` cells, `,` below/fading, `W`/`w` Whirly.

Bots: beginner sees only the desktop screen (src/sim/sight.ts, 1440x900 at the camera's real zoom: half-width = viewRadius x 0.97, half-height x 0.61 at PLAY_ZOOM 1.65; test/sight.test.ts keeps it equal to zoomFor) plus what a player is shown anyway (loose-ring edge arrow, a carried ring once CellView.edible, feelers' pointer). With nothing useful on screen it follows the pointer or walks to the nearest part of the drop it has not seen in 45 s, and remembers the food it was swimming for (15 s). It steers round weeds (aims past the strand's nearer end that is not against the drop edge, and leans off strands it brushes), re-plans every 0.3 s, a bit sloppy, flees chasing hunters; novice is quicker and uses buttons. On divide they keep the design, adding a part a `hasPart` goal names. `expects` parts are added to Speck before the run.

## Targets

Beginner bot, 20 seeds: win ≥ 90% on normal levels, ≥ 60% on bosses. Time: early levels 1-2 min, mid levels 2-4 min, bosses 3-5 min. Hearts lost per run ≤ ~3 on teaching levels. No empty swimming: ~30-40 plant beads per step at these drop sizes, plus bacteria.

Twist checks (same level without its twist): L5 rain is the main route (−84 s, ~64% of growth from pollen; its pollen goal needs it); L7 without the whip 202 s vs 170 s; L9 without weeds 120 s vs 169 s and −1 heart.

## Audit (all 50 levels, beginner bot, 20 seeds, 2026-11-30)

Targets: ch1 win ≥ 90% (L10 ≥ 60%); paid ≥ 80%, bosses (20, 30, 40, 50) ≥ 60%; median 1-5 min; deaths ≤ 0.8; hearts ≤ ~3.5 (≤ ~4 on the level before a boss). Re-run with `for n in $(seq 1 50); do node dev/lab.mjs $n --seeds 20 --quiet; done` after any engine or catalogue change and replace this table.

| L | Name | Win | Median s (min-max) | Deaths | Hearts/run (top cause) |
|---|---|---|---|---|---|
| 1 | First Bites | 100% | 66 (55-80) | 0.0 | 0.0 (none) |
| 2 | Company | 100% | 111 (75-148) | 0.0 | 1.4 (bite:nipper 1.4) |
| 3 | The Ring | 100% | 104 (87-165) | 0.3 | 2.5 (sting:puffball 1.6) |
| 4 | Divide | 100% | 120 (87-162) | 0.0 | 1.8 (bite:nipper 1.8) |
| 5 | Raindrops | 100% | 143 (122-200) | 0.0 | 3.0 (bite:nipper 3.0) |
| 6 | Spiky Business | 100% | 177 (75-587) | 0.1 | 2.8 (bite:nipper 2.8) |
| 7 | Keep Up | 100% | 129 (91-423) | 0.1 | 1.8 (bite:blob 1.8) |
| 8 | Crowded | 100% | 172 (140-203) | 0.0 | 3.2 (bite:nipper 2.3) |
| 9 | Through the Weeds | 100% | 146 (108-302) | 0.1 | 2.6 (bite:nipper 2.5) |
| 10 | Whirly | 90% | 299 (175-396) | 0.2 | 4.9 (crown:whirly 3.6) |
| 11 | Rock Pool | 100% | 130 (93-174) | 0.0 | 0.8 (bite:nipper 0.8) |
| 12 | The Tide Comes In | 100% | 132 (107-181) | 0.0 | 0.9 (bite:nipper 0.9) |
| 13 | Glass Lunch | 100% | 147 (116-174) | 0.0 | 0.7 (bite:nipper 0.7) |
| 14 | Stalker | 100% | 210 (179-292) | 0.1 | 1.9 (bite:stalker 1.9) |
| 15 | Against the Tide | 100% | 149 (123-178) | 0.0 | 1.3 (bite:nipper 1.3) |
| 16 | Night Pool | 100% | 127 (104-165) | 0.0 | 2.9 (bite:nipper 1.7) |
| 17 | Low Tide | 100% | 164 (138-203) | 0.0 | 2.4 (bite:nipper 2.0) |
| 18 | Forams’ Garden | 100% | 151 (114-317) | 0.0 | 0.7 (bite:nipper 0.7) |
| 19 | Spring Tide | 100% | 150 (150-150) | 0.0 | 2.7 (bite:stalker 1.8) |
| 20 | Captain Zoe | 100% | 185 (99-453) | 0.0 | 2.0 (helmet:zoe 1.9) |
| 21 | Warm Water | 100% | 139 (115-177) | 0.0 | 2.4 (heat:vent 1.7) |
| 22 | Bubbles | 100% | 168 (98-464) | 0.0 | 1.7 (bite:nipper 1.4) |
| 23 | Sparkers | 100% | 141 (115-165) | 0.0 | 2.8 (heat:vent 1.5) |
| 24 | Bell Garden | 90% | 132 (99-386) | 0.1 | 1.6 (bite:nipper 0.9) |
| 25 | Eruption | 100% | 178 (149-263) | 0.0 | 3.8 (heat:vent 2.5) |
| 26 | Darters | 100% | 184 (100-387) | 0.0 | 1.9 (heat:vent 1.7) |
| 27 | The Crust | 100% | 155 (121-463) | 0.0 | 2.8 (heat:vent 2.6) |
| 28 | Chimney | 100% | 287 (163-499) | 0.0 | 0.4 (bite:nipper 0.2) |
| 29 | Boiling Point | 95% | 173 (135-541) | 0.0 | 3.8 (heat:vent 3.5) |
| 30 | Mossy | 100% | 154 (73-271) | 0.0 | 1.6 (heat:vent 1.4) |
| 31 | Under the Ice | 100% | 157 (119-237) | 0.0 | 0.6 (bite:frost 0.6) |
| 32 | Moving Light | 100% | 115 (97-159) | 0.0 | 0.3 (bite:frost 0.3) |
| 33 | Sun Stars | 95% | 151 (124-222) | 0.0 | 3.1 (arm:heliozoa 2.6) |
| 34 | Frost Nippers | 95% | 161 (99-261) | 0.1 | 3.2 (bite:frost 3.2) |
| 35 | Closing Ice | 100% | 139 (100-313) | 0.0 | 0.1 (bite:frost 0.1) |
| 36 | Lost Euglena | 95% | 151 (95-341) | 0.0 | 0.9 (bite:frost 0.9) |
| 37 | Long Night | 100% | 168 (114-221) | 0.0 | 1.4 (bite:frost 1.4) |
| 38 | Crystal Maze | 100% | 143 (108-230) | 0.0 | 1.1 (bite:frost 1.1) |
| 39 | Deep Freeze | 90% | 167 (139-579) | 0.0 | 2.9 (arm:heliozoa 2.2) |
| 40 | Hydra | 75% | 199 (138-566) | 0.0 | 1.8 (arm:hydra 1.8) |
| 41 | Deep Water | 100% | 176 (138-248) | 0.0 | 0.1 (bite:nipper 0.1) |
| 42 | Volvox | 100% | 187 (157-240) | 0.0 | 0.1 (bite:nipper 0.1) |
| 43 | Copepods | 100% | 165 (100-421) | 0.0 | 2.2 (bite:copepod 1.3) |
| 44 | Together | 100% | 159 (125-197) | 0.0 | 0.8 (bite:nipper 0.5) |
| 45 | The Current | 100% | 219 (183-250) | 0.0 | 1.6 (bite:copepod 0.9) |
| 46 | Hunter Pack | 100% | 190 (120-596) | 0.0 | 1.7 (bite:copepod 1.1) |
| 47 | Into the Deep | 100% | 167 (129-201) | 0.0 | 0.2 (bite:frost 0.2) |
| 48 | Old Friends | 100% | 228 (200-277) | 0.0 | 1.1 (bite:copepod 0.7) |
| 49 | Many Cells | 100% | 266 (194-321) | 0.0 | 3.0 (bite:copepod 1.6) |
| 50 | Big Daff | 100% | 164 (75-371) | 0.0 | 1.5 (head:daff 1.4) |

All 50 inside the win, time and death targets. Hearts over ~3.5: (L7 eased 4.6 to 1.8 on 2026-11-30: Blob speed 1.25 to 1.0, respawn 20 to 50) L10 4.9 (boss), L29 3.8 (before the boss).

## Lessons (quirks)

- Rain: pollen is 4 meals, so a rain level runs on `grow` + pollen. Size `grow` so pollen is ~60% of growth (L5: 62 + 74 with a drop every 15 s); a level with rain as a side twist (L8) needs `grow` raised ~3-4 a step to keep its time. Crests shove you too: more than 2 Nippers a step in a rain level costs ~1 heart a run more.

- Bots see only the screen. Never let a bot see further than the desktop camera does (src/sim/sight.ts): a bot that sees the whole drop finds rings and bosses the owner never will. A boss arena bigger than ~320 makes the bot (and a player) lose Whirly in the middle.

- The bot eats ~0.5 meals/s, so time ≈ total `grow` meals ÷ 0.5 plus fights. Lengthen a level with `grow`, not by thinning food.
- Drop radius vs plants: ~48 beads in r 210-250 keeps ~8-10 on a desktop screen and 2+ on a phone (the scene zooms in PLAY_ZOOM 1.65, phones ×2 more); half of regrown beads rise near you (sim/spawn.ts NEAR_REGROW). Don't go below ~40 at step 0. Keep drops ≥ 200 at step 0 or hunters spawn on you (they spawn ≥ 0.9 view away when they can).
- Puffballs only become snacks two steps up (15 vs 25.6 × 0.6 = 15.4): a ring on a step-0 Puffball needs a 3-step level, as L3.
- The last step is never "played" in grow goals: you win on arrival. Put the arena in the last step for boss/survive/pop goals.
- Grow goals use absolute step indices; with `startStep` > 0 count from there.
- Hunters of your own tier hurt most just after a grow (the new step's Nippers rise near you); 2 per step is plenty in ch1.
- Owned rings: a player replaying a level (or given the part by an earlier reward) gets no ring for a part they own at that tier: carriers spawn ringless, loose rings are skipped, `ring {part}` goals start met, Divide lights at once in rings-light-it levels. Keep `hasPart` in any goal that needs the part worn, and expect the lab to run with `unlockedBefore(n)` so first plays are measured.
- Rings: carriers are extra members of a matching population and are never respawned. Loose rings appear when their step becomes current.
- Rings that need wearing: the bot's editor only adds parts a `hasPart` goal names, so a "take X and wear it" level wants `all [ring X, hasPart X, …]` plus `divide` (the ring lights it). Speck already has tier-1 eyespots, so `hasPart eyespot` is always true; use a tier-2 eyespot ring.
- The bot's editor puts a spike where it fits first (about 0.67 rad, front side), and the whip on the tail; a spike placed on the tail would leave no room for the whip.
- Spikes barely change the beginner bot's numbers (0-5 stings a run): it flees Nippers instead of letting them bite the spike. Count Nipper pops from the step after (step-0 Nippers become jaws-sized prey: add them to the next step as `tier: 0`, slower, quick respawn).
- Parts never come from `reward.parts` any more (owner, 2026-11-30): every part is a carried ring (or a boss's `bossDrop`), and every level with one has a `ring` goal so it can't be won without the pickup. While the player can't hurt the carrier yet (levels 1-2), give the ring `killer: 'nipper'`: once the carrier is on screen (or after 25 s) a Nipper darts in from beyond it, pops it and swims off, never touching the player (sim/errand.ts). Rewards keep cosmetics and colony grants. Hunters never eat a mutation carrier (it is the player's to beat), and a carrier lights the dark round it (2.6 of its radii) so it is never lost at night. Body size: mouths and plates keep their full working arc at every size; only the membrane room shrinks. A kill counts as a drain once your sucker has drained the cell, even if the jaws finish it. From level 4 on (Divide is taught there), every non-boss level with a mutation has `divide: { meals: 200 }` so the pickup lights Divide and the player can wear it at once (owner, 2026-11-30: "it requires to take jaws but I can't split to put them").
- Chapter 1 has no loose rings: every mutation drops from a cell you eat or pop (L3 Puffball, L6 Grazer, L7 a hunting Nipper, L9 a Grazer behind the weeds). A carrier with `at` starts there: put a teaching carrier within ~100 wu of the centre (L6), a search one further (L7, L9). Carriers glow gold, a pulsing amber aura once you can hurt them (`attackable`); loose rings stay for paid levels that already use them.
- Blobs: `speed` 1.25 at step 0 is a real chase (~1.3 hearts/run); 1.35 drops the win share to 85%.
- Weeds: keep both ends of a strand at least 3 player radii inside the drop of the step it matters in. A strand that meets the edge makes a pocket; the bot then only goes round the open end.
- Tune species speeds only in `src/sim/constants.ts` (`NPC`); part numbers only in `src/design/catalogue.ts`; then re-run every level.

## Paid chapters (2-5): format, content, lab

Paid levels live in `games/inkcell/content/chN/lNN.ts` (one `LevelDef` each), listed in `content/chN/index.ts` (`CHN_LEVELS`), exported by `content/paid.ts` (`INKCELL_PAID_LEVELS`, package export `@16bitink/inkcell/content`, served to owners by `apps/web/src/games/content.server.ts`). The game re-validates every level (`src/app/levels.ts installPaidChapters`): a bad level is skipped and logged. Worked examples: `content/ch2/l11` (rocks, a carrier ring), `l12` (tide), `l16` (night), `l20` (Zoe); `content/ch3/l21` (heat), `l22` (bubble columns), `l23` (Sparkers, eruptions), `l30` (Mossy). `test/level.paid.test.ts` validates them all.

Carried-over design: the lab runs chapter N's levels 1-5 from `chapterStart(N)` and 6-10 from `chapterStart(N+1)` (src/sim/presets.ts: CH2_START = end of chapter 1, CH3_START = end of chapter 2, CH4_START = end of chapter 3, CH5_START = end of chapter 4, every part at tier III), plus `expects` (tier I, where they fit). Chapter 4's first half runs on CH4_OPEN (CH4_START rearranged with room for feelers and toxin). When a goal's part does not fit, the bot's editor takes a part off (a sucker replaces the filter mouth first). `--design chN` forces one. Speeds: ch2 start 3.7 radii/s (37 wu/s at step 0), ch3 3.8, ch4 3.6 (vs Speck 2.3).

```
node dev/lab.mjs 12 --seeds 20 --quiet             # paid levels by number (from games/inkcell)
node dev/lab.mjs 16 --seeds 20 --quiet --notwist   # without twists, hazards and lanes (ride/hold goal parts dropped, survive-in-dark becomes survive)
node dev/lab.mjs 20 --design ch3
```
Snapshot letters: `O` rock, `^` hazard, `:` lane, `1-8` next markers (`x` done), `q` diatom, `m` mat, `F d S c` Foram, Glowbug, Stalker, Comb larva, `Z L U D` Sparker, Bell, Sulfur blob, Darter. The audit line adds per-run counters (diatoms, mats, rides, drains, hold s, dark s, markers, coughs).

### New level fields (src/level/types.ts)

- `twists` (up to 6), besides rain:
  - `{ kind: 'current', mode: 'tide'|'steady', angle, strength, period?, phase?, brings?, bringsKind? }`: flow towards `angle` at `strength` player radii/s (tide: × sin(2π(t/period + phase))). Cells and you drift at the full flow, food at 0.6. In a rock's lee (4 rock radii downstream, rock-wide) the flow drops to ~12%. `brings`: diatoms (or `bringsKind: 'plant'`) each half-cycle washes in just off screen upstream of you; 40 s life.
  - `{ kind: 'dark', light, from?, until? }`: night (3 s fades). Light pool `light` player radii round you (+1.2 with glowing eyes). Bots see only lit things; hunters see 60% as far unless a Glowbug flash lights you. At night eaten beads regrow anywhere (no near-you regrowth): the dark is for searching.
  - `{ kind: 'drain', keys: [{ at, scale }] }`: drop radius × scale over time (linear, holding the last): low tide.
- `rocks: [{ x, y, r, kind?: 'sand'|'ice' }]` (24): solid circles (SimView.rocks). Keep `r` + 3 start radii off the centre.
- `weeds[].kind: 'crust'`: a crust wall (same physics as algae). `steps[].mats` keeps mat beads on crusts (any mouth, 1 meal, DNA 1).
- `steps[].diatoms`: glass boxes (radius 0.42 player radii, 3 meals, DNA 4): jaws crack them (normal speed ×0.5), other mouths take ~6× longer.
- `steps[].nearHeat` 0..1: share of beads/mats that grow just outside hazards.
- `hazards: [{ x, y, r, damage, kind?, points?, beat? }]` (12): `damage` hearts/s inside (no hurt flash; respawn/grow invulnerability protects). `beat: { every, offset?, warn 1.5, burst 1.2, burstDamage 1.2, push 4, reach 1.8 }`: rumble, then a blast to reach × r that burns and pushes out.
- `lanes: [{ a, b, r, speed }]` (12): capsules that carry everything towards b at `speed` player radii/s (slower at the sides). A ride = enter in the first 40%, leave past 90%.
- `markers: [{ x, y, r? }]` (8): reached in order (r default 2 start radii).
- `look: { water, depth }`: backdrop override (defaults by chapter; a ch2 night level gets `tidepool-night`).
- Goals: `crack {count}`, `reach {count?}`, `ride {count}`, `hold {seconds, within?=3}` (near a hazard's edge with a meal in the last 4 s), `drain {count}` (sucker pops and swallows), `survive {seconds, in: 'dark'}`, `eat food: diatom|mat`. The validator refuses ride/reach/hold/survive-dark goals without lanes/markers/hazards/dark.
- `reward`: + `eyes` (starry, brave, glowing, crown), `trims` (frost), `colony { size 1-3, look, parts: 'tier1'|'full' }`.
- Bosses: `zoe { step, hp, scale, x, y, speed, cycle { idle, dizzy, charge? } }`, `mossy { step, scale, x, y, path, speed, coughs, pull { reach, strength }, cycle { walk, slurp, cough?, stomp? } }`.

### Chapter 2 species (tier 0; ×1.6 per tier; measured with `--species`, speeds vs Speck)

| Species | r wu | hp | behaviour | wander / rush wu/s | notes |
|---|---|---|---|---|---|
| foram | 14 | 4 | graze | 4.5 / 8.5 | plates III at the front only (60% off hits from ahead); turns the shell to you or a hunter at 0.7 rad/s (Shelled cells above): circle it or catch it distracted; good ring carrier |
| dinoflagellate (Glowbug) | 8 | 1 | glow | 6.1 / 11.1 | spins; bumped, flashes 2 s (light 6 own radii, CellView.glow) and shows you to hunters |
| stalker | 12 | 2 | charge | 7.9 / 27.3 | aim 0.7 s → straight charge 1.3 s (0.73× the ch2 player) → recover 1.6 s (drifts: bite it then) |
| comb (Comb larva) | 19 | 3 | drift | 6.9 / 11.6 | harmless; a big snack once a step up (list it as `tier: 0` in step 1) |

Diatoms are food (`steps[].diatoms`, or the tide's `brings`).

### Chapter 3 species

| Species | r wu | hp | behaviour | wander / rush wu/s | notes |
|---|---|---|---|---|---|
| sparker | 12 | 3 | zap | 3.1 / 7.8 | every 3.2 s: glows 0.9 s (act 'charging'), zaps 2.6 own radii: 1 heart, stuns cells 1 s. A Shock stun resets its beat |
| bell (Bell cell) | 11 | 2 | anchor | 0 | on a stalk from a crust (CellView.anchor); whirls plant beads in; touched, snaps back shut 2.2 s |
| sulfur (Sulfur blob) | 26 | 5 | graze | 7.4 / 11.7 | big, slow, harmless; competes for beads |
| darter | 9.5 | 2 | pack | 9.9 / 26.6 | chases only with a mate within 9 radii; scatters when you swim at it or a mate is hurt. Shock the pack, then bite |

### Twist parameters and results (20 seeds, beginner, 2026-11-30)

- L11 Rock Pool: 100% 130 s, 0.8 hearts. Rocks only (no tide).
- L12 tide `strength 1.8, period 44, brings 8`: 100% 132 s, ~38 diatoms a run (~110 of 194 growth meals). Without the tide (`--notwist`) 261 s: the floods are the food. A tide without `brings` was neutral (food bunches downstream, which helps as much as the flow hinders).
- L16 night `light 2.4`: 100% 127 s, hunters 2.9 hearts/run; without it 103 s and 0.5 hearts. The night is danger first (hunters out of the dark), searching second. Light 4.5 made no difference: the nearest food is usually lit.
- L20 Zoe (`hp 12, scale 2.6, speed 4.6, idle 2.6 / dizzy 4.5 / charge 4`, 8 grains, tide 0.9): 100% 185 s (99-453), helmet 1.9 hearts; without the tide 136 s.
- L21 vents `damage 0.35`, nearHeat 0.45: 100% 139 s, heat 1.7 hearts/run, 10.6 mats (1.9 without vents): the food is by the heat.
- L22 four columns `speed 6`: 100% 168 s (98-464), 4 rides.
- L23 Sparkers + eruptions `every 16`: 100% 141 s, zap 1.0 + heat 1.5 hearts.
- L30 Mossy (`scale 3.4, coughs 3, walk 7 / slurp 4.5 / stomp 3.5`): 100% 154 s (73-271); vents add 1.4 hearts (144 s without).

### Boss cycles

- **Captain Zoe**: idle (aims, turn 1.6 rad/s; BossView.aim) → charging (straight, `speed` + the flow along its track; helmet = front 0.65 r hurts 1 heart and throws you sideways) → ram a rock: dizzy (tail = back 0.45 r, BossView.weak; jaws bite, others nibble 0.5, spikes sting, one hit / 0.6 s) → idle. The edge only stops it (no dizzy). The bot hides on the far side of the grain cheapest to reach. Keep 6-8 grains around 130-200 wu from the centre in a 330 arena.
- **Mossy**: walking (along `path`, a stomp ring every `stomp` s; 1 heart if within 1.25 r) → slurping (turns to you 0.7 rad/s; cone ±0.9 rad pull from the tube; tube tip hurts) → walking. Shock within (shock power × your radius) of its skin while slurping: cough (pose 'coughing'); `coughs` coughs → 'tun' (won). Bites do nothing. Every bot presses Shock at Mossy mid-slurp (and at a hunter/Stalker/charging Sparker in reach; Dash when a hunter is on its tail).

### Lessons

- The bot (and a player) is eat-limited, not search-limited, at ch1 food densities: a twist that only moves food around does not change the time. Give a twist a gift (tide `brings`, rain pollen) or a cost (night hunters, heat hearts) and measure that.
- Late-chapter levels are run with the next chapter's start design: tier III mouths eat fast, so give them more `grow` (L16 needed 56/66 at 22 beads).
- Rocks shelter from the tide; put a few near the centre so the lee is reachable at step 0.
- Lanes must sit inside the step-0 drop (x ±205 in a 240 drop) or the bot cannot reach their start.
- Tune new species in `src/sim/constants.ts` (`NPC`, `STALKER`, `SPARKER`, `BELL`, `DARTER`, `GLOW`, `DARK_SIGHT`, `LEE_LENGTH`), never in level files.

## Chapters 4-5: Winter Pond and The Old Lake

Worked examples: `content/ch4/l31` (cold, shafts, snow algae, dark, Frost Nippers, a carrier ring), `l32` (drifting shafts, eat snow), `l33` (Sun-animalcules, a loose toxin ring), `l36` (escort, rolling ice bubbles), `l40` (Hydra); `content/ch5/l41` (the colony, a level grant), `l43` (protect, Copepods, a circling pack), `l50` (Big Daff and the ending). Tests: `test/sim.pond.test.ts`. Lab snapshot letters: `+` lit shaft, `=` ice crystal, `x` snow alga, `H e f V C a s` Sun-animalcule, Euglena, Frost Nipper, Volvox, Copepod, water flea baby, sister. The audit adds snow, light s, escorted, poisoned, herded, protect s, colony max, sisters left, boss hp left.

### New level fields

- Twist `{ kind: 'cold', slow }` (0.3-1): everyone outside a lit shaft swims at `slow` × speed. Pair it with `{ kind: 'dark', light: 3 }`: shafts are light sources, so the bot (and hunters) see what is in them.
- `shafts: [{ x, y, r, to?, period?, phase?, from?, until? }]` (8): warm, lit water. Drifts (x, y) → `to` → back once a `period` (smooth); lit `from`-`until` (3 s fades). Inside: full speed, the player counts `light` seconds, hunters see you at full range.
- `steps[].snow`: snow algae (plant diet: filter or sucker; 1 meal, DNA 2) kept in lit shafts; they wilt 8 s after the light leaves them; half the regrown ones come up in the shaft nearest you (`SNOW.near`).
- `ice: [{ points, r, from?, until }]` (12): a crystal growing from `points[0]` (put it on the edge) to its full length between `from` and `until` s; solid like weeds. The validator keeps its tip off the start.
- Rocks `kind: 'ice'` (ice bubbles) may `roll` (player radii/s): they wander slowly and bounce off the edge.
- `escorts: [{ x, y }]` (4): lost Euglenas. Within 4.5 of your radii one follows you (keeps up with you); in a lit shaft it is saved; farther than 13 radii it is lost again (waits where it is). Hunters chase a following one; popped or swallowed, it is home again 3 s later. A lost one keeps still and is not hunted.
- `colony: { size?, start?, look?, parts? }`: the colony in this level on top of the save's (createSim opts; the lab uses `colonyBefore(n)`, the design table's rewards: 41 → 1, 42 → 2, 43 look, 45 → 3, 46 tier I parts, 49 full). `start` sisters are with you from the start.
- `ending: 'fry'`: winning sets SimView.ending (L50).
- Goals: `light {seconds}`, `escort {count?}` (default all), `poison {count, species?}` (a full toxin dose; any hunter by default), `colony {count}` (sisters with you now), `protect {seconds, count?}` (seconds with ≥ count sisters alive; the clock pauses below), `herd {count}` (Volvox pushed into a lit shaft), `eat food: 'snow'`. The validator wants shafts for light/herd/eat-snow, escorts + shafts for escort.
- Bosses `hydra { step, hp, scale, x, y, tentacles, reach, arc?, curl, cycle { sweep, rest, open? } }`, `daff { step, hp, scale, x, y, pull { reach, strength }, turn?, cycle { idle, sweep, jump, watch?, jumpEvery? } }`.

### Toxin and feelers

- Toxin (button): a cloud at the back vent, `power` × your radius, 4 s. Cells steer away from a cloud within 1.5 own radii of its edge; inside one they choke (0.25 × speed). 0.6 s inside = a full dose: sick 8 s (CellView.act 'sick', `poison`), slow, fleeing, harmless; counted once per cell for poison goals. A cloud on a Sun-animalcule's arms shuts them 7 s; on a Hydra arm it curls it. Sisters and escorts are never hurt by clouds.
- Every bot presses Toxin when a hunter is where the cloud will be (within cloud radius + half its radius of the back vent), and at Hydra arms; a cloud dropped early only repels (cells steer off a cloud's edge). With a poison goal and the gland ready, it swims past a still lurker on the side it is on (the vent passes over it) instead of keeping clear; otherwise it still presses on a hunter on its tail.
- Feelers: SimView.pointerTo (rings, then the nearest food you eat) works in the dark; the bot follows it when nothing lit is on screen.

### Chapter 4 species (tier 0; measured with `--species`, vs Speck)

| Species | r wu | hp | behaviour | wander / rush wu/s | notes |
|---|---|---|---|---|---|
| heliozoa (Sun-animalcule) | 16 | 4 | catch | 1.2 / 1.9 | basks: drifts into the nearest shaft. Arms reach 2.4 own radii (CellView.reach): caught = a heart, held 1.2 s at 0.25 speed (Dash breaks free), then a flick throws you clear and the arms rest 2.2 s drawn in (act 'shut', harmless). Toxin shuts them 7 s. The bot keeps clear of the arm tips (a ring inside them is worth one catch) |
| euglena | 9 | 2 | light | 10.4 / 15.5 | swims to the nearest lit shaft and eats its snow algae (and beads); good ring carrier (one jaws III bite) |
| frost (Frost Nipper) | 11.5 | 4 | lurk | 1.4 / 12 | still in the dark; lunges (`chase` s) at a colony member it sees; never enters the light (backs out, gives up when you go in) |

### Chapter 5 species

| Species | r wu | hp | behaviour | wander / rush wu/s | notes |
|---|---|---|---|---|---|
| volvox | 22 | 6 | roll | 3.1 / 5.1 | you push it (it gives way, 2.4 radii/s); filter/sucker nibble a plant meal every 0.5 s, never the last hp (regrows 1 / 5 s); jaws pop it into plant beads; herded in a lit shaft (act 'home') |
| copepod | 12 | 3 | jump | 3.9 / 9.6 | aims 0.75 s (act 'aim': the telegraph to sidestep), leaps (9 own radii/s impulse), glides 1.1 s, rests 1.4 s; jaws + tail spikes |
| flea (Water flea baby) | 13 | 2 | drift | 5.0 / 7.8 | harmless; a big snack a step up |
| any hunter, `behaviour: 'circle'` | | | circle | | rings its prey (sisters first) at 5 own radii, one darts in for 1.3 s every ~3.5 s |
| sister (never placed) | your r | her design's hearts | ally | your speed and turn | follows 2.6 radii behind, forages within 6 radii of you (half of each meal's growth and DNA is yours; her meals count for your eat goals), fights hunters within 7 radii if her parts include a weapon (colony.parts): jaws bite, spikes sting, a Toxin gland puffs a cloud on a hunter on her tail, a Shock organelle zaps one in reach (her own cooldown); unarmed, she runs past you with the hunter behind her (a decoy). Her pops and swallows count as yours (audit `sister pops/meals/tools`); grows with you, copies redesigns |

Hunters (`hunt`, `lurk`, `jump`, `circle`) go for the nearest colony member they see: you, a sister, or an escorted Euglena. Without sisters or escorts they only ever see you (chapters 1-3 unchanged).

### Twist results (20 seeds, beginner, 2026-11-30; `--notwist` in brackets)

- L31 cold 0.6 + dark 3 + 6 shafts, snow 26/30: 100% 157 s (205 s): the light is the gift (fast, fed); Frost Nippers 0.7 hearts.
- L32 three drifting shafts, eat 65 snow: 100% 122 s (236 s with plain beads instead).
- L33 3+1 Sun-animalcules basking in shafts: 95% 151 s, arms 2.6 hearts (100% 207 s without, arms 1.6: they guard the light).
- L34 poison 3 Frost Nippers, two shafts lit all level, 5 lurkers respawn 8: 95% 161 s, frost 3.2 hearts, deaths 0.1 (was 40%, 22.9 hearts: the shaft went out at 100 s and the bot puffed too early, so the cloud only repelled them).
- L36 two escorts, 3 Frost Nippers: 100% 151 s, frost 1.5 hearts (187 s, 0.2 hearts: the light is quick, the dark dangerous).
- L40 Hydra (hp 8, 5 arms reach 1.8, curl 26, sweep 3 / rest 2.5, open 8; step-0 grow 55): 80% 212 s, arms 1.8 hearts (85% 165 s without the cold: the cold is the cost).
- L41 colony of 1: 100% 182 s (197 s alone: the sister's meals).
- L43 protect 100 s with 2 sisters, 3 Copepods + a circling pair: 100% 165 s, copepods 2.2 hearts (was 85%, 4.0 before sisters kept up and fought).
- L44 pop 8 Nippers, 2 unarmed sisters from the start (`colony.start`, no level parts grant): 100% 159 s; without the colony (`--notwist`) 185 s: they forage half their meals to you and lead hunters to your jaws.
- L38 five cracks, four crystals, step-0 grow 64: 100% 143 s (was 104 s with three cracks; the validator's grow-step rule is right: the last step is the final size).
- L50 Big Daff (hp 45, scale 3.6, pull 2.6 / 2, cycle idle 2.5 / sweep 4 / jump 1.2, jumpEvery 3), 3 sisters with full parts: 100% 164 s (0% without a colony: nobody else can bite).

### Boss cycles

- **Hydra**: rooted. Arms take turns round the body: one sweeps its zone (± `arc`, `sweep` s; touching it = a heart, thrown off), then `rest` s with all arms still (harmless). A cloud touching an arm curls it (`curl` s). All curled: pose 'curled', the body (BossView.weak) takes bites for `open` s, then every arm uncurls together. The bot keeps off the sweeping arm and the next one, swims along a resting arm and drops toxin from its back vent; it always knows where the Hydra is (rooted).
- **Big Daff**: watches the colony member nearest in front of its head (re-picked every `watch` s; BossView.target). idle (turns to it) → sweeping (a cone current to the head, `pull`; the head hurts; its legs are busy, so its back takes bites from anyone it is not watching) → idle; every `jumpEvery` sweeps it jumps to land beside its target (ring wave, a heart under it). Sisters draw it when watched (hold off beside its head) and bite its back otherwise; the bot does the same.

### Lessons

- A bot hopping light to light commits to the next shaft for 10 s (it dithered at a shaft's edge and starved: L38 seeds stuck 600 s).
- A hunter after a sister (swimming at her, she is nearer) is 'busy': the bot bites it from behind instead of fleeing.
- Light must be the gift: with snow spread over every shaft the bot starved in the dark (40%, 333 s on L31); half the regrowth in your shaft (SNOW.near) and hopping light to light made it 100% 157 s.
- A boss whose danger comes to wherever you are (Hydra's "nearest arm sweeps") cannot be learned: 5% wins. Turns round the body can.
- A weak spot open all the time melts with three sisters biting (L50 in 59 s); open it only in one pose.
- Hunters swallow a Euglena whole (ratio < 0.85): escorts come back home when swallowed too.
- Late ch4/ch5 designs carry toxin III: the bot's clouds poison hunters on its tail (0.5-2 a run) even where no goal asks.
- Tune chapter 4-5 numbers in `src/sim/constants.ts` (`SNOW`, `SHAFT`, `POISON`, `HELIO`, `ESCORT`, `ALLY`, `VOLVOX`, `JUMP`, `CIRCLE`, `NPC`).
