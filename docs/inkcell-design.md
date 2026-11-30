# InkCell: design and build contract

Game #11 (proposed 2026-11-30). A cell-stage evolution game: start as a speck in a drop of water, eat, grow, divide and redesign your cell with the parts you find. The genre is the cell stage of Spore (2008); the rules, names, creatures and art below are our own. Reference for how that genre plays: github.com/imtracehi/openspore (`src/cell_*.rs`), read only for genre conventions, never for assets or names. Nothing in the game, store page or promo uses "Spore" or EA's names.

Name: **InkCell** (owner's suggestion, kept). Alternatives considered: InkSpeck, InkBlob, InkGerm ("germ" reads as gross). Never anything with "Spore" (EA trademark).

## Pitch

> Start as a speck. Eat, grow, divide, and redraw yourself.

Under an old microscope, a drop of puddle water is a whole world. Your cell eats green beads, dodges hunters, and every time it divides you redraw the daughter: a whip tail to go faster, jaws to hunt, spikes to keep hunters off. As you grow, the view zooms out: what chased you is now a snack, and something enormous rises out of focus from below.

## Pillars

1. **Your creature is yours.** The editor is the heart. Every part shows on the body and changes how it plays (a spike really hurts what it touches; a whip tail really pushes). Your design carries across every level and chapter.
2. **The zoom-out.** Growing a step zooms the camera out and brings the next size of life up from the blurry depth (the microscope's focus). This is the moment to sell in shorts.
3. **Regrow every level** (InkFish's pillar, [[inkfish-restart-pillar]]): each level starts small from a spore; variety comes from goals, twists and chapter mechanics, not from keeping size.
4. **Pleasant realism** ([[no-gross-food]]): real microorganisms, drawn cute. Popped cells burst into round protein beads, never gore. No parasites, no disease germs.

## Art direction

- Pen and ink scientific plates, like Ernst Haeckel's *Kunstformen der Natur* (1904, public domain): fine contour lines, stipple shading, hatching, delicate watercolour washes, on InkFish's cream paper (`#f4eddc`, ink `#1b1a1f`). The bar is [[art-painterly-not-doodle]]: a finished illustration, not a doodle.
- **Cells are drawn in code** with a copy of InkFish's `Pen` (`games/inkfish/src/art/pen.ts`), because the editor composes them: body outline, membrane double line, cytoplasm stipple, nucleus, vacuoles, a colour wash, and each part. Three boil frames per texture, as InkFish.
- **Big characters and backdrops are generated** in InkFish's ink style through ElevenLabs, as InkBrick's Skip and Brumm (`games/inkbrick/dev/art/build_ink_characters.py`, style reference `apps/web/public/covers/inkfish.png`): the chapter bosses, the out-of-focus depth silhouettes, the slide and the drop's edge, menu and map art.
- The play area is a water drop on a glass slide. Its edge (the meniscus) is a drawn border; past it the dry slide continues, never mirrored ([[mobile-essentials-bigger]]).
- Depth = focus: the next size of life swims below the focal plane as soft, blurred, low-contrast ink; things that are now too small fade to specks.

## Core loop

1. **Swim.** The cell turns towards the pointer, the stick or WASD and swims; turning rate and speed come from its parts.
2. **Eat.** Food depends on the mouth:
   - Filter mouth: plant food (green algae beads, drifting).
   - Jaws: protein beads (from popped cells) and cells small enough to swallow whole.
   - Sucker: both, slower (drains a touching cell).
3. **Protein.** Every meal gives protein, the editor's currency: the building blocks parts are made of (owner, 2026-11-30: renamed from "DNA points" so DNA means only the mutation you find; DNA is the recipe, proteins are the building blocks).
4. **Grow.** Meals fill the growth bar. A full bar is a size step: the cell grows, the camera zooms out, the size of life one step up rises into focus, the smallest fades out.
5. **Find parts.** Some cells carry a **mutation**: a short glowing strand of DNA (a golden double helix). Eat or pop the cell and the mutation drops out of it, like loot: it bursts free, and you swim over and take it to unlock a part (or its next tier); your next daughter can wear it. A carrier glows gold, brightly and pulsing once you can eat it (owner, 2026-11-30: mutations drop from cells you beat, never lie loose in chapter 1; no helix orbiting the carrier, just the glow). (Owner, 2026-11-30: renamed from "gene ring"; players didn't read the bead loop as DNA. Code keeps the internal name `ring`; every player-facing word and picture says mutation.)
6. **Divide.** After enough meals the Divide button lights up. The cell splits (mitosis animation), and the editor opens for the daughter. Spend protein on parts, reshape the body, recolour. Back in the water you play the daughter, at full health.
7. **Danger.** Bigger cells and spiked ones hurt you. Hunters eat smaller cells of other kinds too (a food chain: you stay their first choice; their kills leave protein beads to scavenge), and armoured Forams turn their shell to whatever threatens them (owner, 2026-11-30). Three hearts per level life; losing them all hatches a new spore at the level's start of that size step (no lost design or protein). Three lives per level (InkCrab's rule); out of lives means retry the level. **Dividing gives back a lost life** (one more cell, up to three; the HUD's cell icons under the hearts; owner, 2026-11-30).

## Parts (12 kinds, tiers 1–3)

| Kind | Slot | Effect |
|---|---|---|
| Whip tail (flagellum) | back | top speed |
| Cilia fringe | anywhere | turning and a little speed |
| Jet vacuole | back | Dash button: a burst, cooldown |
| Filter mouth | front | eats plants |
| Jaws | front | bites cells, eats protein |
| Sucker | front | drains cells and plants, slow |
| Spike | anywhere | hurts what it touches |
| Toxin gland | back | Toxin button: leaves a cloud that hurts |
| Shock organelle | anywhere | Shock button: zaps nearby cells |
| Shell plates | anywhere | less damage on that side |
| Eyespot | anywhere | wider view (camera zooms out a bit), threats marked at the edge sooner |
| Feelers | front | arrow to the nearest food or mutation |

Each part has a protein cost per tier and a maximum count. Several mouths are allowed (omnivore), but mouths may not overlap, so the front arc limits how many fit. The editor steers cilia and plates to the body's sides (on long bodies they don't fit the pointed ends). Parts sit on the membrane at an angle (0 = front); spikes and plates work on the side they face. Buttons appear only when the design has that part (phone: one button per active part, ≥ 48 px).

**Body size I–III** (owner, 2026-11-30: "once you get more mutations there is no space to add them"). An editor control above the gauges (three steps like a part card's Grade row, plus "Room N% used"), not a placed part. Each size shrinks every membrane and shell part's footprint ×0.8 (II = ×0.8, III = ×0.64: room +25%, +56%; parts keep their reach and effects), adds a heart, and costs ×0.9 turn and ×0.95 top speed (the heavier cell); all four numbers are `BODY_SIZE` in `src/design/bodySize.ts`. No protein cost: the slower cell is the price, so small-and-nimble vs big-and-loaded is a real choice. Downsizing is allowed while the parts still fit ("No room at size I: remove the Jaws"). The art draws one more folded membrane wall per size and the parts a touch narrower. Size II drops from Captain Zoe (L20), size III from Mossy (L30), next to the part each already drops; locked steps say "beat Captain Zoe" / "beat Mossy". Saved as `CellDesign.size` (missing = I, so old saves and NPCs are untouched) and the save's `bodySize` (a save that cleared L20/L30 is owed it). Presets: chapter 3 starts at II, chapter 4 on at III.

**Body:** an outline with an aspect (round to long) and a bulge (heavier front or back), plus a colour wash (8 inks) and a pattern (plain, stipple, stripes, rings). The body's area sets mass and hearts slightly; long bodies turn slower.

## World and scale

- Each level is one drop. World units are fixed per size step; a size step multiplies the cell's radius and the camera's view by about 1.6.
- A level runs through 2–5 size steps. Each step has its own population (tier). Tier n-1 creatures become food or fade; tier n+1 appear blurred below and rise when you reach n+1.
- Currents (chapter mechanic) push everything slowly; the drop's edge is a soft wall.

## Structure and monetization

Five chapters of ten levels ([[levels-50-default]]), numbers running on (Level 11 is chapter 2's first, [[level-numbers-run-on]]). Chapter 1 free, no sign-up; the full game is a one-time purchase at $4.99 (Stripe lookup key `inkcell_full`, the owner creates the price). Level 10 of each chapter is a boss.

| Ch | Drop | Twist | New parts | Boss |
|---|---|---|---|---|
| 1 Puddle (free) | rain puddle on a garden path | huge raindrops hit off-screen: a wave crest sweeps the drop and washes in pollen | whip tail, cilia, filter, jaws, spike, eyespot | **Whirly**, a rotifer whose crown of cilia pulls everything into a whirlpool |
| 2 Tide Pool | rock pool by the sea | the tide pulls in and out; glowing dinoflagellates at night | shell plates, jet vacuole | **Captain Zoe**, a crab larva (zoea) with a spiked helmet |
| 3 Hot Spring | warm mineral spring | hot vents and bubble columns, hot zones drain hearts | shock organelle, sucker | **Mossy**, a tardigrade (water bear) |
| 4 Winter Pond | under the ice | cold slows everyone; light shafts through cracks | toxin gland, feelers | **Hydra**, a polite but grabby hydra |
| 5 The Old Lake | deep lake, the finale | colony: your daughters swim with you | all tier 3 | **Big Daff**, a water flea; ending: your colony becomes the first many-celled creature (a tiny fish fry: a nod to InkFish) |

Characters are funny creatures ([[characters-animals]]): every species has a face (eyespots), a name and a temper. The player's starting cell is called **Speck**.

### Chapter 1 levels (draft; the level builder may adjust)

| Lvl | Name | Goal | Teaches |
|---|---|---|---|
| 1 | First Bites | eat 12 green beads, grow 1 step | steering, eating |
| 2 | Company | grow 2 steps; Nippers appear | dodging hunters, hearts |
| 3 | The Mutation | pop a Puffball and collect its mutation (jaws) | mutations unlock parts |
| 4 | Divide | divide once and add jaws; grow 2 steps | Divide, the editor |
| 5 | Raindrops | eat 5 pollen grains the rain brings and grow 2 steps (a drop every 12-18 s: telegraph, crest, pollen in its wake; dazed Nippers can be escaped or bitten) | rain is a gift: read the telegraph, ride or brace the crest, collect the pollen |
| 6 | Spiky Business | eat the Grazer that carries the spike mutation; pop 3 Nippers | spikes |
| 7 | Keep Up | escape a Blob (amoeba) chasing through the drop; eat the hunting Nipper that carries the whip tail mutation | speed parts |
| 8 | Crowded | grow 4 steps in a busy drop | everything so far |
| 9 | Through the Weeds | algae strands block the way; catch the Grazer behind them that carries the eyespot mutation | vision |
| 10 | Whirly | survive and beat the rotifer: dodge its pull, bite its tail when it tires | boss |

Ch1 species: Green Beads (algae, plant food), Rods (bacteria, drift, tiny food), Grazers (filter mouth, harmless), Nippers (jaws, small hunters), Puffballs (spikes, defensive), Blobs (amoebas: big, slow, engulf anything smaller), Whirly.

### Something new after every level (owner, 2026-11-30)

Every level ends with at least one new thing to try in the editor. Parts only ever come from mutations that drop from a glowing cell you beat (owner, 2026-11-30: never handed out on the win card); in levels 1-2, before Speck can kill anything, a Nipper darts in and pops the glowing cell for you, and bosses drop theirs when beaten. The win card adds the cosmetics (inks, patterns). The win card names it ("New: Whip tail") with a **Redraw your cell** button that opens the editor at once, and the new item carries a "new" mark in the tray (and on the level card's Redraw button) until the player has seen it. Each level also pays enough protein to afford its new thing (costs live in `src/design/catalogue.ts`; the lowest beginner-bot DNA per level covers them, checked 2026-11-30).

Speck starts with filter 1, cilia 1, eyespot 1, the teal ink and the plain pattern.

| Lvl | New for the editor | How |
|---|---|---|
| 1 | Whip tail I + moss ink | mutation (a Nipper pops the glowing Grazer for you) + ink on the win card |
| 2 | Cilia II + stipple pattern | mutation (a Nipper pops the glowing Grazer for you) + pattern |
| 3 | Jaws I | mutation (Puffball) |
| 4 | Filter mouth II + rose ink | mutation (Grazer, your first jaws kill) + ink |
| 5 | Jaws II + stripes pattern | mutation (Nipper, the rain knocks it silly) + pattern |
| 6 | Spike I | mutation (Grazer) |
| 7 | Whip tail II | mutation (Nipper) |
| 8 | Spike II + ochre ink | mutation (Puffball) + ink |
| 9 | Eyespot II | mutation (Grazer) |
| 10 | Cilia III + rings pattern + violet ink | mutation dropped by Whirly when beaten + ink and pattern |

The remaining inks (sky, madder, sepia) and tier-3 parts come with chapters 2–5. Inks and patterns stay locked until earned, so cosmetics are rewards too.

## Chapters 2–5 (owner, 2026-11-30: "each chapter should have some difference")

Every chapter is its own world. It changes **five things** against the chapter before: the look (water colour and backdrop), a signature twist that changes how you swim, 4–5 new species, two new parts, and a boss with its own kind of fight. Each also brings at least two **new goal kinds**, so its levels don't repeat chapter 1's "eat, grow, find the mutation". The every-level reward rule above holds in every chapter: the table in each chapter's section says what each level gives.

Cosmetics: each paid chapter brings one ink and one new pattern: sky + spots (2), madder + scales (3), sepia + frost (4), and a ninth ink, gold, + glow (5; glow shimmers like the night pool's dinoflagellates). New eye looks (starry, brave, glowing, crown) and a membrane trim come as rewards too.

Tier-III schedule (each part once): cilia 10, jaws 13, whip 15, spike 17, filter 18, eyespot 19, plates 20, jet 27, sucker 29, shock 30, feelers 37, toxin 39.

### Chapter 2, Tide Pool (Levels 11–20)

- **Look:** clear blue-green sea water, sand grains as boulders, glass diatom shells as scenery. Night levels are dark blue-black.
- **Twist, the tide:** a current that pulls one way, slackens, then pulls the other way, on a cycle the HUD shows (a small tide dial). Swim with it to fly, brace against it, or hide in the lee of a sand grain. **Night:** darkness, with only a small pool of light round you; dinoflagellates flash blue when anything bumps them, which lights the way but also shows you to hunters.
- **New parts:** shell plates (I, II) and jet vacuole (I, II; Dash).
- **Species:** Diatoms (glass boxes of food: any mouth eats them slowly, jaws crack them fast), Forams (slow, armoured shells with thread arms; mutation carriers), Dinoflagellates (spinning, two whips, glow when bumped), Stalkers (Didinium-like ambushers that charge in straight lines and need a moment to turn), Comb larvae (drifting, harmless, big snacks).
- **Boss, Captain Zoe** (crab larva, spiked helmet, salutes): charges across the pool in straight lines with the tide. Dodge so it rams a sand grain and gets dizzy, then bite its tail. Harder when the tide turns behind it.
- **New goal kinds:** crack N diatoms; reach marked places (shell markers) against the tide; survive the night.

| Lvl | Name | Goal | New for the editor |
|---|---|---|---|
| 11 | Rock Pool | grow 2 steps; a Foram carries a mutation | Shell plates I (mutation) |
| 12 | The Tide Comes In | grow 3 steps while the tide turns | Sky ink (mutation: Jet vacuole I from a Comb larva) |
| 13 | Glass Lunch | crack 10 diatoms | (mutation: Jaws III from a Comb larva) |
| 14 | Stalker | dodge the Stalkers' charges, take the mutation from one | (mutation: Shell plates II from a Stalker) |
| 15 | Against the Tide | reach 3 shell markers in order | Spots pattern (mutation: Whip III from a Comb larva) |
| 16 | Night Pool | grow 2 steps in the dark | (mutation: Jet vacuole II from a Glowbug) |
| 17 | Low Tide | the pool shrinks as the water drains; survive and grow | (mutation: Spike III from a Nipper) |
| 18 | Forams' Garden | pop 4 Forams (armour only at the front) | (mutation: Filter III from a Foram) |
| 19 | Spring Tide | night and the strongest tide together | (mutation: Eyespot III from a Glowbug) |
| 20 | Captain Zoe | boss; take both drops | (mutations: Shell plates III and **Body size II**, both dropped by Captain Zoe) |

### Chapter 3, Hot Spring (Levels 21–30)

- **Look:** warm amber water, mineral crusts in orange and ochre, rising bubble columns.
- **Twist, heat and bubbles:** hot plumes over vents slowly cost hearts while you're inside them, and some vents erupt on a beat (a rumble, then a hot burst). Bubble columns carry you fast in one direction like express lanes. Food grows thickest near the heat, so every meal there is a small risk.
- **New parts:** shock organelle (I, II; Shock) and sucker (I, II).
- **Species:** Mat cells (carpets of food on the crust), Sparkers (zap anything near them on a rhythm), Bell cells (Vorticella on springy stalks: anchored, they whirl food in and snap back when touched), Sulfur blobs (big slow grazers), Darters (fast, cowardly hunters in packs of three).
- **Boss, Mossy** (a tardigrade, sleepy and enormous): walks the crust on eight stubby legs and slurps cells with its mouth tube. Shock it while it slurps and it coughs; three coughs and it curls into a sleeping barrel (its "tun"), and you win. Its stomps send waves.
- **New goal kinds:** ride N bubble columns to the top; hold your ground near a vent for T seconds while eating; drain N cells with the sucker.

| Lvl | Name | Goal | New for the editor |
|---|---|---|---|
| 21 | Warm Water | grow 2 steps beside the vents | Sucker I (mutation) |
| 22 | Bubbles | ride 4 bubble columns, grow 2 steps | madder ink |
| 23 | Sparkers | take the mutation from a Sparker | Shock organelle I (mutation) |
| 24 | Bell Garden | drain 6 cells with the sucker between the Bell cells | Sucker II (mutation: Bell) |
| 25 | Eruption | grow 3 steps while vents erupt | Scales pattern |
| 26 | Darters | pop a pack of 3 Darters | Shock organelle II (mutation) |
| 27 | The Crust | eat 30 from the mats near the heat | Jet III (mutation: Sulfur blob) |
| 28 | Chimney | climb a chain of bubble columns to the top of the spring | starry eye look |
| 29 | Boiling Point | everything, with eruptions on a fast beat | Sucker III (mutation: Sparker) |
| 30 | Mossy | boss; take both drops | Shock III and **Body size III** (mutations: Mossy drops both) |

### Chapter 4, Winter Pond (Levels 31–40)

- **Look:** cold blue-grey water under a ceiling of ice crystals; shafts of light through cracks; dark everywhere else.
- **Twist, cold and light:** everyone is slow in the cold. Inside a light shaft it is warm: you swim at full speed and food grows there. The shafts drift slowly as clouds pass, so the good water moves. Ice crystals grow from the edges and close passages during the level.
- **New parts:** toxin gland (I, II; Toxin) and feelers (I, II; point to food in the dark).
- **Species:** Snow algae (food, only in light), Sun-animalcules (Heliozoa: spiky stars with long thin arms that catch what touches them), Euglenas (green, quick, they swim towards light and steal its food), Frost Nippers (slow but tough hunters that wait in the dark), Ice bubbles (trapped air: solid, roll slowly).
- **Boss, Hydra** (polite, a little grabby, says sorry): rooted to the ice, with long tentacles that sweep the water in turns. Toxin clouds make a tentacle curl up for a while; with all of them curled, bite the body.
- **New goal kinds:** stay in the light for T seconds total; escort a lost Euglena back to a light shaft; poison N hunters.

| Lvl | Name | Goal | New for the editor |
|---|---|---|---|
| 31 | Under the Ice | grow 2 steps, light to light | Feelers I (mutation) |
| 32 | Moving Light | eat 25 snow algae as the shafts drift | sepia ink |
| 33 | Sun Stars | take the mutation past the Sun-animalcules | Toxin gland I (mutation: Euglena) |
| 34 | Frost Nippers | poison 4 Frost Nippers | Feelers II (mutation: Euglena) |
| 35 | Closing Ice | grow 3 steps before the ice closes the way | Frost pattern |
| 36 | Lost Euglena | lead a lost Euglena back to the light | Toxin gland II (mutation: Euglena) |
| 37 | Long Night | the shafts fade; survive and eat by feelers | Feelers III (mutation: Euglena) |
| 38 | Crystal Maze | reach the far crack through growing ice | brave eye look |
| 39 | Deep Freeze | everything, colder | Toxin III (mutation: Euglena) |
| 40 | Hydra | boss | Hydra's gift: frost-white membrane trim (a body edge style) |

### Chapter 5, The Old Lake (Levels 41–50), the finale

- **Look:** deep green-brown lake water, big and dim, lots of life, sunlight from far above.
- **Twist, the colony:** when you divide, the sister cell no longer swims away: she stays as an ally (up to three). Allies follow you, eat, and fight what you fight; you lose them if they're popped. Goals and bosses here are made for a team.
- **New parts:** none; all twelve parts reach tier III by chapter 4. Chapter 5's rewards are the colony itself (one, two, three sisters; then sisters that copy your look and finally your parts) plus the gold ink, glow pattern and new eye looks.
- **Species:** Volvox (rolling green colony balls: food from the outside, an obstacle when big), Copepods (jumpy hunters that leap in bursts), Water flea babies, Hunter packs (mixed groups that circle), the depth's own giants rising from below.
- **Boss, Big Daff** (a water flea, bossy, enormous): sweeps currents with its legs like Whirly but three times bigger, and jumps. The colony must split up: one cell draws its attention while the others bite. Defeated, it drifts off sulking.
- **Ending:** your colony clumps together, the cells take jobs, and a tiny fish fry swims off into the lake (a nod to InkFish).
- **New goal kinds:** grow a colony of N; protect your colony for T seconds; herd Volvox.

| Lvl | Name | Goal | New for the editor |
|---|---|---|---|
| 41 | Deep Water | divide and keep your first sister | gold ink + colony of 1 |
| 42 | Volvox | herd 3 Volvox into the light | colony of 2 |
| 43 | Copepods | colony of 2 survives the Copepods' jumps | sisters copy your colours (ally look) |
| 44 | Together | pop 6 cells with your colony | glow pattern |
| 45 | The Current | grow 3 steps in the lake current | colony of 3 |
| 46 | Hunter Pack | protect your colony for 2 minutes | sisters share your parts at tier I (allies fight with your spikes and jaws) |
| 47 | Into the Deep | descend to the dark depth and back | glowing eyes look (lights the dark a little) |
| 48 | Old Friends | Whirly, Zoe, Mossy and Hydra appear as friendly cameos; grow 4 steps | a crown eye look |
| 49 | Many Cells | colony of 3 and grow to full size | sisters share your parts at full tier |
| 50 | Big Daff | boss and the ending | the fish fry in the gallery |

Level builders may change names and goals to fit the engine, but keep each level's twist, the reward rule and the chapter's new goal kinds.

## Controls

- Mouse: the cell swims towards the pointer at its parts' speed and slows to a drift when the pointer is on it. Click or Space: the active part's button (Dash/Toxin/Shock; if several, keys 1–3).
- Keys: WASD / arrows steer, Space and 1–3 the active parts, E or D the Divide button when lit, Esc/P pause.
- Phone: a fixed-base stick, a button per active part, a Divide button; landscape. Every touch screen gets the stick on the left (a tablet's floats at the bottom left of the water; a phone's sits at the foot of the left panel), since touch never steers by pointer. Follow docs/mobile-playbook.md and `packages/game-sdk/src/phone.ts` from the start (targets 44–48 px, text ≥ 16/14, zoom the play view in, sound toggle on menu, map and pause card).

## Build contract

Package `games/inkcell` (`@16bitink/inkcell`), Phaser 4 + TypeScript, dev server port **5182**, branch `feat/inkcell`. Same shape as InkBrick:

```
src/sim/      headless rules (Node-safe, no Phaser): world, cells, parts, AI, food, growth, divide, goals, rng
src/design/   CellDesign, part catalogue (costs, tiers, slots, effects), body outline geometry (shared by sim, art and editor)
src/level/    level format, validator, ch1/ (bundled); content/ch2..5 (paid, server only)
src/art/      the Pen, cell and part drawing, textures, generated images (img/) + manifest
src/scenes/   Phaser scenes: Boot, Play (water, cells, zoom, depth), Editor
src/ui/       DOM screens: menu, chapter map, level card, pause, end cards, editor panels
src/app/      flow, save (localStorage + host.progress merge), analytics via host.track
dev/          index.html harness, specimens page (every species and part), lab CLI (runs a level with a bot, ASCII summary)
test/         vitest: sim, design, level validation, save merge
```

Rules for every agent:
- Everything that decides play lives in `src/sim` and runs in Node, so bots, the lab and tests use the same rules as the game.
- `CellDesign` (src/design) is the one description of a cell. NPC species are `CellDesign`s plus a behaviour; the same renderer draws the player and every NPC, and the same geometry places part hit areas (a spike's tip, a mouth's arc) in the sim.
- Deterministic sim (seeded rng, fixed step), so a level plus a seed replays the same.
- Art: anything new on screen goes through the art pipeline (Pen-drawn for cells and parts, generated for bosses and backdrops). Never ship a stand-in rectangle or circle as finished art.
- Site wiring like InkBrick: `apps/web/src/data/games.ts` entry (status `playable`, `released` set to the ship Sunday), `apps/web/src/games/loaders.ts`, `content.server.ts`, `versions.ts`, `apps/web/package.json` dependency, analytics events as the other games.
- Don't commit; the coordinator commits after the owner's go-ahead.

## Music and ambient (Nov 30)

Eight instrumental tracks from ElevenLabs Music (`eleven_music_v2_5`, one 60 s take each, 900 credits each) and five ambient beds from ElevenLabs sound effects (`eleven_text_to_sound_v2`, 17 credits each, about 7,300 credits in all). Raw takes live in `games/inkcell/dev/music/raw/` (git-ignored). `dev/music/make_loops.py` finds where each take best meets its own start, blends the join (equal power), evens loudness, pads 0.5 s each side and writes mono MP3s to `src/audio/music/` (64 kbps) and `src/audio/ambient/` (48 kbps) plus `src/audio/tracks.ts` (about 3.5 MB together). `--score` ranks takes by how well they loop. The bed takes came back only 1-2 s long (no duration was set), so each bed is grown from random 0.6 s grains of its take (water is alike all over) and closed with a 2 s crossfade.

| Track | Where | Loop | RMS dBFS |
|---|---|---|---|
| theme | menu, map, level cards, editor | 37 s | -22 |
| puddle | chapter 1 play | 39 s | -21 |
| tidepool | chapter 2 | 38 s | -23 |
| hotspring | chapter 3 | 42 s | -22 |
| winterpond | chapter 4 | 48 s | -24 |
| oldlake | chapter 5 | 38 s | -23 |
| boss | any level with a boss | 45 s | -20 |
| ending | over the ending, plays once | 35 s | -21 |

Beds (play only, off on menus and the ending): puddle 30 s, tidepool 32 s, hotspring 28 s, winterpond 34 s, oldlake 36 s, all at -30 to -32 dBFS and level 0.25.

Code: `src/audio/musicPlan.ts` (pure rules: `trackFor(screen, chapter, boss)`, `ambientFor`, levels 0.5 on screens, 0.32 in play, 0.18 paused, a dip to 60% for 1.4 s at the "grow" zoom-out), `music.ts` (`LoopPlayer`: lazy decode, Web Audio gap-free loop, 1.2 s crossfades, two decoded kept), `soundSettings.ts`, `tracks.ts` (generated). `App.music(screen, chapter, boss)` picks the track on every screen; the ending sets `ending`. The synth water hum plays only until a chapter's bed has loaded (or while music is off).

Switches: one **Sound** card with **Music** (tunes and the ambient water) and **Effects**, opened from the menu and map speaker buttons and the pause card; each switch brings the card back. The play HUD's speaker and key M are a quick mute (anything on turns all off, all off turns all on). Saved as `sound` (effects) and `music` in the save; a save with only the old `sound` carries it to both. Music that is off is never fetched; chapter 1 fetches the theme, puddle, boss (only on a boss level) and the puddle bed. `dev/musiccheck.mjs` checks the fetches.
