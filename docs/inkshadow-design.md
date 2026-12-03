# InkShadow: design and build contract

A future game (owner's idea, 2026-12-02). **Status: designed and parked** until PixelLab credits are back (the art needs them); nothing is built yet. A roguelite action platformer: every run starts again from the bottom of the castle, and every run unlocks something that stays. The genre is the one Dead Cells (Motion Twin, 2018) made popular. Our rules, names, places, creatures and art are our own, and nothing in the game, store page or promo uses that game's name, characters or places.

Name: **InkShadow** (the owner's).

## Pitch

> Every foe you beat leaves its shadow behind. Call it, and it fights for you.

## What makes it ours (the owner's four rules)

1. **Shadows.** A beaten foe leaves its shadow on the floor for a few seconds. Call it, and it rises and fights beside you. You can have one shadow at a time; more slots are unlocked later. Every shadow starts at level 1 and levels up as it fights.
2. **You start at level 1 every run** and level up by fighting.
3. **Shadows have rarity:** grey, green, blue, violet, orange (the InkTanks and InkHeroes shades, [[rarity-colours]]).
4. **Items have rarity too,** in the same five colours.

## Pillars

1. **Every foe is a recruit.** The moment the game sells, in play and in shorts: a foe pops, its shadow pools on the floor glowing in its rarity colour, you call it, and it rises in ink. Beating a boss leaves the boss's shadow.
2. **Two levels climb together.** You and your shadow both start at level 1 and grow by fighting. By the end of a good run, both are strong.
3. **Every run unlocks something** (the owner's "unlocking something on every turn"). Even a short run that ends in the first area pays for at least one new thing at the lantern. This is a rule with a bot test, not a hope.
4. **Loot you read at a glance.** Five rarity colours on items and shadows, and a compare card that shows what is better at a glance (green and red arrows).
5. **Fast and fair.** Every attack is telegraphed, a roll dodges anything, and there are no hits from off screen. It plays well on a phone.

## Story and characters

Characters are animals ([[characters-animals]]); names use plain letters ([[plain-letters-in-names]]).

- **Flint**, a white stoat, the lamplighter of Inkwood Keep. The hero. He carries a lantern on his back.
- The night the great inkwell in the tower tipped over, ink ran down through the castle, and every creature it touched turned into a **blot**: an ink copy of itself that serves the one on the throne.
- Flint's lantern keeps him whole. When he falls, he wakes at the lantern by the gate and climbs again.
- **No killing, no gore.** Beating a blot frees the creature: the ink lets go, the rat or toad shakes itself off and scurries away, and only its shadow stays on the floor. That shadow is what Flint calls. Freed creatures show up later at the Lantern camp (a small reward you can see).
- At the top waits **Lord Sootpaw**, the castle's old black cat, who drank the spilled ink and calls himself the Ink King.
- Ending: Flint sets the inkwell upright. Every shadow goes home to its creature, and the castle wakes up.

## The run

A run climbs five areas of the keep, from the cellars to the throne. Each area is one generated level built from hand-made rooms and ends with a boss. Between areas, a **Lantern Rest** (a safe room) refills the healing flask and has a small shop.

| # | Area | What's different there | Foes | Boss |
|---|---|---|---|---|
| 1 | **The Cellars** (free) | dripping pipes, cages, barrels you can break | rats with swords, toads (tongue lash, leap), bats (swoop), hedgehogs (curl and roll) | **Warden Gnash**, the rat jailer with a giant key ring |
| 2 | **The Rooftops** | wind gusts push you, tiles crumble | crows (dive), squirrels (acorn slings), magpies (steal coins, drop them when hit) | **Mother Magpie** and her nest of stolen shiny things |
| 3 | **The Sunken Library** | flooded floors, ladders, shelves that topple | owls (wing slash), mouse scribes (throw ink pots), frogs (swim and leap) | **The Librarian**, a great horned owl who throws books |
| 4 | **The Clock Tower** | moving gears and swinging pendulums | moles with hammers, weasel spear guards, fox duelists (they parry) | **Old Tock**, the mole clockmaker inside his clock |
| 5 | **The Ink Throne** | the ink tide rises, so you climb against it | cats (pounce), badger knights (elite shields) | **Lord Sootpaw**, the Ink King |

**Lengths (targets):** an area takes 5–8 minutes and a full run 35–45 minutes. A first-time player's first run ends in the Cellars after about 4–6 minutes.

**After the Ink King:** **Darker Nights** 1–5. Each makes the next run harder (more elites, new foe moves, fewer flask charges) and better (higher rarity odds, new blueprints). This keeps owners playing after the ending.

### Rooms and generation

- Each area has about 25 hand-made room chunks: entrance, corridor, climb shaft, arena (the doors lock until the fight is won), treasure, shop, elite, blueprint room, exit and boss.
- A seeded generator joins 8–12 rooms into one main path with 2–3 side branches (treasure, a blueprint behind a challenge door). Every room has a fight or a find in it, never an empty corridor ([[no-empty-walking]]).
- A map (M on keyboard, an icon on phones) shows the rooms you've seen.
- Seeds make the daily run possible later (below).

## Flint: moves and controls

- Run, jump and **double jump** from the first run (jumping should feel good straight away).
- **Roll:** about 0.35 s of invulnerability, then a short cooldown. It passes through foes.
- **Two weapons** (A and B), **two skills** (on cooldowns), **Call** (shadow), **Flask** (heal, limited charges, refilled at each Lantern Rest).

| Action | Keyboard | Phone |
|---|---|---|
| Move | A/D or arrows | left stick |
| Jump / drop through | Space / S+Space | big button |
| Roll | Shift | big button |
| Weapon A / B | J / K | big buttons |
| Skill 1 / 2 | U / I | small buttons |
| Call shadow | E | small button, glows when a shadow is in reach |
| Flask | Q | small button |

Phone rules come from [mobile-playbook.md](mobile-playbook.md): targets of 44–48 px or more, a zoomed-in play view, and a sound toggle.

## Player level (resets every run)

- Flint starts every run at **level 1**. Beating foes gives XP (elites ×3, bosses ×10). The cap is level 20; a full run ends at about 17–19.
- Every level up adds about +8% max HP and +6% damage on its own, and offers **a pick of 3 Talents** (the game pauses for the card choice). There are three kinds:
  - **Blade:** damage, attack speed, crits.
  - **Lantern:** HP, flask, roll and defence.
  - **Shadow:** your shadows' damage, HP, XP gain and traits.
- Targets: about level 5 at the end of the Cellars, 9 after the Rooftops, 12 after the Library, 15 after the Clock Tower.

## Shadows

**Raising one**
- When a foe is beaten, its **shadow pool** stays on the floor for 6 s, glowing in the colour of its rarity. A prompt says "E Call".
- Call it, and the shadow rises in about 0.4 s while Flint keeps moving. It follows Flint and fights with that species' own moves: the foe's AI on our side. A rat shadow swings a sword; a bat shadow swoops.
- **Slots:** 1 at the start, up to 3 (owner, 2026-12-02: both ways). A permanent unlock bought with Sparks ("Second Shadow", later "Third Shadow") adds that Talent to the level-up picks; you then take it during a run. So every run starts with one slot, and the unlock decides whether more can be earned.
- When the slots are full, calling a new pool opens a quick **compare card** (time slows to 25%): new vs current, with rarity, level and traits. Swap or keep. A shadow you swap out goes free, and its level goes with it.

**Rarity** (rolled when the foe falls, so you see the colour before you decide)

| Rarity | Normal foe | Elite | Miniboss | Boss | Stats | Traits |
|---|---|---|---|---|---|---|
| Grey | 62% | — | — | — | ×1.0 | 0 |
| Green | 25% | — | — | — | ×1.15 | 1 |
| Blue | 10% | 70% | — | — | ×1.3 | 2 |
| Violet | 2.5% | 25% | 80% | — | ×1.5 | 2 + a rare trait |
| Orange | 0.5% | 5% | 20% | 100% | ×1.8 | 3 + the species' **ink art** |

- **Traits** (examples): Swift (+20% speed), Sturdy (+30% HP), Leech (heals Flint for 1% of its damage), Brave (draws foes' attention), Spiteful (bursts into ink when it fades), Echo (10% chance to strike twice), Guardian (blocks one shot aimed at Flint every 5 s), Hunter (+25% against elites).
- **Ink art:** each species has one special move that only its orange shadow uses, every ~8 s. For example, the rat calls three little rats, the toad's tongue pulls a foe in, the bat screeches to stun.
- **Boss shadows** are orange and fight with a smaller version of the boss's moves (Warden Gnash's key-ring spin). This is the big moment of every run, and a shorts moment.

**Levels**
- Every shadow starts at **level 1**, whatever it was as a foe. It gains XP from the damage it deals and the foes it beats, up to level 10, at about +12% HP and damage per level. A level-up pops a small ink number over its head.
- Pacing target: a shadow called at the start of an area reaches about level 4–5 by its boss.

**Fading:** at 0 HP a shadow fades into Flint's lantern and comes back 15 s later at the same level. You only lose a shadow by swapping it out or when the run ends.

**Between runs (owner, 2026-12-02):** shadows are lost when a run ends; every run starts fresh.

**The Shadow Book:** every species and rarity you have ever called is recorded. It is a collection that only grows ([[no-streak-fear]]). Unlocks let you start a run with a grey or green shadow from the book, at level 1.

## Items

**Slots:** two weapons, two skills, one charm.

**Kinds**
- **Weapons** (12 at the start, about 30 with blueprints): sword, twin daggers, spear, hammer, rapier (parries), bow, crossbow, throwing knives, shield (block and parry), whip, lantern staff (fire), ink brush (a long lash).
- **Skills** (about 10): ink bomb, spark trap, hook (pulls a foe), lantern flash (stun), caltrops, smoke, shadow surge (your shadows dash and strike), ink wall, and more.
- **Charms** (about 10): passives, such as +1 flask charge or a heal when you roll through a foe.

**Rarity**

| Rarity | Stats | Affixes |
|---|---|---|
| Grey | ×1.0 | 0 |
| Green | ×1.1 | 1 |
| Blue | ×1.2 | 2 |
| Violet | ×1.35 | 2 + a rare affix |
| Orange | ×1.5 | a named item with a unique effect |

- Item power also grows with the area: damage = base × (1 + 0.6 × (area − 1)) × rarity. A grey sword from the Library beats a green one from the Cellars, so you keep finding upgrades.
- Drops depend on the area and the foe, never on how the player is doing (the InkTanks rule).
- They come from chests, elites, bosses and the Lantern Rest shop, which takes **coins** (an in-run currency, gone at the run's end).

## Unlocks between runs ("something new every run")

- **Sparks** (little lantern flames) drop from foes, chests and bosses. **They are kept win or lose:** dying never takes them. You spend them at the Lantern camp after a run.
- **Blueprints:** rare drops, one per foe species and some from rooms. Once found, a blueprint is kept forever; spend Sparks to put its item into the loot pool.
- **The unlock tree:**
  - **Arsenal:** new weapons, skills and charms, from blueprints.
  - **Lantern:** flask charges 1 → 4, flask strength.
  - **Shadows:** "Second Shadow" and "Third Shadow" (they put those Talents into the level-up picks), a starting shadow from the book, shadow XP.
  - **Forge:** better rarity odds, five steps.
  - **Start kit:** choose your starting weapon.
  - **Looks:** Flint's coats and lantern colours.
- **The rule:** prices are set so that every run pays for at least one unlock, even a first-area death after about 5 minutes. The end-of-run card always names something new ("New: Spear"), with a button that goes straight to the Lantern. The lab checks this over 20 beginner-bot runs.
- After the very first run, the first unlock is a second flask charge, which teaches the loop.

## Structure and price

- **Free:** the Cellars and Warden Gnash, with no sign-up. Free runs still earn Sparks and unlock Cellars items, so the loop is complete. Beating Gnash in the free game ends the run with "The Rooftops are in the full game".
- **Full game:** all five areas, Darker Nights, and every blueprint. A one-time purchase at $4.99 (Stripe lookup key `inkshadow_full`; the owner creates the price).
- **Later, the Daily Run:** the same seed for everyone, keyed by local date, free, ranked by time, following [daily-playbook.md](daily-playbook.md). It feeds the site's `/daily` calendar.

## Art: pixel art from PixelLab (owner, 2026-12-02)

PixelLab has side-scroller characters, animations (`animate_character`) and side-scroller tilesets, and InkHeroes' battles already use the pipeline (`games/inkheroes/dev/pixel/`). Keep it "ink" in palette: dark ink outlines, a cream-paper and sepia world, so the solid-black shadows stand out. The UI uses pixel frames and a pixel font like InkHeroes' battle (24/18 px on phones, [[mobile-essentials-bigger]]).

- **Scale:** a 640×360 view drawn at an integer zoom (×3 at 1080p), 16 px tiles, Flint about 40–48 px tall in a 64 px frame, foes in 32–96 px frames, bosses 128–192 px.
- **Sound:** weapon hits and swings are generated recordings (PixelLab `create_sound_effect`, the InkTanks lesson); the rest Web Audio synth as in the other games.

What has to be drawn:
- Flint with about 8 animations (idle, run, jump, fall, roll, two attacks, hurt).
- About 20 foes and 5 bosses, each with 4–6 animations.
- 5 tilesets, parallax backdrops, items as icons.

All of it is generated, never drawn in code ([[paint-over-big-structures]]).

**Shadows cost no extra art.** A shadow is its foe's own sprite drawn in solid ink with two glowing eyes and a rim in its rarity colour. The world is drawn on cream paper, and shadows are pure ink, which also makes them easy to read in a fight.

## Engine contract (headless)

- `src/sim`: a pure TypeScript simulation at a fixed 60 Hz step, with no Phaser. It covers bodies and tile collision, hitboxes and hurtboxes, foe and shadow AI, XP, loot rolls with a seeded RNG, and the room generator. Phaser only draws it. This makes bots, tests and the daily seed possible (InkCell and InkBrick's split).
- **Bots:** beginner and skilled. **Lab CLI:** `npm run lab -- --runs 20 --bot beginner` prints, per run:
  - time per area and the cause of death
  - Flint's level per area
  - shadow levels and rarities called
  - Sparks earned against the cheapest unlock still locked
- Dev port **5183**, folder `games/inkshadow`, branch `feat/inkshadow`.

## Build phases

Following [agent-orchestration.md](agent-orchestration.md):

1. **Art test.** Flint (idle, run, roll, attack), one foe, one Cellars tileset, and the shadow look, all on one screen. The owner approves the look before anything is mass-produced.
2. **Engine** (one Opus agent): the sim, movement and combat feel, 3 weapons, shadows (call, follow, fight, level, fade, swap), XP and Talents, item rarity, the generator with 8 test rooms, the bot and the lab.
3. **The Cellars** (Opus builds the first rooms and foes, Sonnet the rest): 25 rooms, 5 foes, elites, Warden Gnash, the Lantern Rest, unlocks v1, the paywall, the site entry. This is the first owner playtest.
4. **Areas 2–5**, the ending and Darker Nights (paid).
5. **The Daily Run.**

## Decisions (owner, 2026-12-02)

| Question | Answer |
|---|---|
| Art style | Pixel art from PixelLab, in an ink palette |
| More shadow slots | Both: a Sparks unlock puts "Second/Third Shadow" into the level-up Talents |
| Shadows between runs | Lost every run; the Shadow Book remembers and can give a weak starting shadow |

The rest of this page is Claude's draft and can still change at the owner's playtest.

## Before the build starts

- **PixelLab credits** (out on 2026-12-02). Check with `get_balance`. The art test needs roughly one hero, one foe and one tileset; the whole game about 25 characters with 4–8 animations each, 5 tilesets and backdrops.
- The engine (phase 2) needs no art and could start before credits return, with placeholder boxes, if the owner wants the game sooner.
