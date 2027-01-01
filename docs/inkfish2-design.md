# InkFish 2: art direction and technology

Status: art test only (2026-12-23). No game code yet.

- `games/inkfish2/dev/arttest-real`: the current, photorealistic test.
- `games/inkfish2/dev/arttest`: the first test, drawn in ink. Rejected by the owner.

InkFish 2 keeps InkFish's rules and its flat, side-on movement. The fish, reef, light and shadow are real 3D.

## The look: hyperrealistic, vivid reef

It should look like a wildlife film: real species, real scales, sunbeams, rippling light. Colours sit at the vivid end of what is real.

### Style prompt

Put this first in every image prompt, then add the lines for the type of picture.

> Hyperrealistic wildlife photograph, National Geographic quality. Vivid but natural colours, crisp fine detail, clear tropical water. Real species with correct anatomy. No illustration, no cartoon, no plastic 3D render, no text.

**Fish skin** (the exact side view matters, because it is wrapped on the model):

> A single [species, colours]. Exact flat side profile, facing right, whole fish in frame, horizontal, mouth closed. All fins spread, pectoral fin folded flat against the body. Every scale visible, wet skin, translucent fins with fine rays, clear glossy eye. Perfectly even soft shadowless lighting, no hotspots. Plain solid pure white background, no shadow, nothing else. Wide landscape image, fish fills 85% of the width.

**Coral and props:**

> [Coral], seen straight from the side, flat base at the bottom, extremely detailed texture, sunlight from the upper left, cut out on plain solid pure white, no cast shadow, not cropped.

**Far background:**

> Wide-angle underwater photograph seen straight from the side at eye level. Upper two thirds open water with sunbeams slanting from the upper left. Lower third a distant [place] fading into blue haze. No fish, no divers, no surface, no text.

### Rules

- The sun always comes from the upper left, in the pictures and in the game.
- The player is always blue and yellow, and no other fish in the level uses that pair.
- The water takes red away with distance. Fish on the playing plane keep their full colour, so they stand out.
- No gore: prey disappears in a puff of bubbles.

## How it stays fast

The camera never leaves the side view, so the detail can live in pictures instead of geometry.

| Part | How it is made |
|---|---|
| Fish body | Sculta loft of about 500 faces, built from outline points marked on the photo, with the photo wrapped on it |
| Fins | One flat sheet with the photo's cut-out shape, bending with the tail |
| Scales and roundness | A light map baked from the photo and the body shape (`prep.py`) |
| Coral | Photo cut-outs pressed into shallow domes, drawn in batches |
| Rocks | One Sculta boulder, repeated, with a reef photo wrapped on it |
| Rippling light | One small tiling picture, sampled twice |
| Far reef | One photo that drifts slowly with the camera |

Everything is drawn in one pass, with no post-processing. If a device falls below 50 fps, the game lowers its resolution instead of dropping frames.

### Measured on the development Mac, 2560 × 1440

| | Ink version | Realistic version |
|---|---|---|
| Time to draw a frame | 4.4 ms | 2.8 ms |
| Draw calls | 490 | 46 |
| Triangles | 384,000 | 282,000 |

Both hold 60 fps, also with the processor slowed four times. That does not slow the graphics chip, so it does not stand in for a phone. **Not tested on a real phone.** Textures are 2.3 MB for the whole scene.

## Technology

| Need | Choice | Why |
|---|---|---|
| 3D engine | **Three.js** (0.188, MIT), WebGL 2 | Small, and leaves the custom water shader in our hands |
| Rules and levels | InkFish's `src/logic` and `src/levels` | Neither imports Phaser |
| Physics | None | Movement and collisions stay 2D on one plane |
| HUD and menus | HTML and CSS over the canvas | Sharp text, easy phone sizes |
| Models | **Sculta** scripts to GLB, at build time | Text sources in git, about 20 KB per body |
| Skins and scenery | Generated photos (about 190 ElevenLabs credits each) | The realism comes from here; Sculta alone cannot make it |
| Swimming | Vertex shader | No skeletons to rig |

`src/scenes` is tied to Phaser and has to be rewritten: that is most of the work.

### Sculta notes

- GPL-3.0: use it as a tool and ship only the GLB files. Never bundle its WASM package in the game.
- Three weeks old. Pin 0.4.7 and commit the GLB files beside their sources. The readme describes `smooth_add`, but 0.4.7 on npm does not have it; `add` and then `remesh` does the job.

## Alien sea test (chosen look, 2026-12-23)

The owner asked for a glowing alien ocean with radiant colours, alien fish, particles and underwater light sources. It keeps the realistic engine above. Code: `games/inkfish2/dev/arttest-alien/`.

- **Our own species.** References are for mood only. Never copy another film's or artist's creatures, and never use the word Pandora in the game or its marketing.
- **Picture prompts:** "Hyperrealistic wildlife photograph of an original alien [animal] from another world's ocean, believable living animal, film creature quality", then the species, then the fish skin or plant lines above. Ask for "no glow spilling on the background".
- **Colour roles:** the player is violet with cyan and magenta markings, prey are lime, orange or pink lanterns, and danger is dark armour with orange cracks. Only predators and hot vents mix black and orange.
- **Glowing markings:** the shader makes bright, pure colours in the picture shine, so no extra glow map is needed.
- **Lamps:** plants, jellyfish, vents and fish are real lights. The nearest eight light each pixel, and a lamp fades out before it loses its place.
- **Particles:** plankton that the fish stirs up, a wake, a burst on each bite, vent embers and bubbles.
- **Eating:** a burst of sparks, and the player's light takes the prey's colour for a moment. Swallowed fish are not shown in the belly: tried, and the owner did not like it.
- **A giant** crosses the haze behind the reef.

### Mouth and bite (`jaw.js`)

- One closed-mouth picture is enough. The head is cut along the lip line, both jaws turn around a hinge in the cheek, and the skin stretches less the further it is from the lips. The jaws also push forward as they open.
- A new species needs its lip line marked from hinge to nose in `LIPS`, and three mouth colours. Teeth in the picture split by themselves if the line runs between them.
- The inside is a small mesh: palate, floor and a throat that unfolds and glows.
- **Your bite:** the mouth opens as prey comes near in front, you lunge, the prey is pulled in within 0.15 s, the jaws snap, and the picture holds for 0.05 s with sparks. You cannot bite what is behind you.
- **Predators:** they gape and speed up when you are in front, and bite when you reach their teeth. The giant only yawns.
- Reduced-motion settings turn off the camera shake.

At 2560 x 1440 on the development Mac, before the mouths were added, it took 3.7 ms a frame against 2.2 ms for the reef in the same run, with 48 draw calls, at 60 fps. With the mouths it is 52 draw calls and about 350,000 triangles, still at 60 fps. Not tested on a phone.

## Big map and evolution (prototype, 2026-12-23)

Folder: `games/inkfish2/dev/maptest`. Owner's request: bigger maps that are not fully open, with caves and islands, places that open as you grow, and a choice of ability at each growth stage.

### The map

- One map is 132 x 46 units, many screens wide and several deep: open sea, two islands that break the surface, a trench and five caves. Drawn from plain numbers in `field.js`.
- **Every blocked place opens with size or with an ability.** Cards are random, so a gate that only an ability could open would leave some players stuck.

| Gate | Opens at | Or sooner with |
|---|---|---|
| Narrow crack to the nest | small fish only | crystal door from the other side |
| Blue crystal | size 3 | Strong jaws, one size sooner |
| Pink crystal (vault) | size 4 | Strong jaws, one size sooner |
| Current to the island spring | size 4 | Long fins, at any size |
| Dark cave | always open | Lantern skin lets you see |

- Goal: find four pearls. The small map fills in as you explore.
- Losing all lives ends the visit, as in the first InkFish (owner, 2026-12-26): the last bite in slow motion, then a card with Try again (the level from the beginning) and Level map. Finished levels and saved pearls stay. Rounds with friends keep their own rules.
- `check.mjs` floods the map with every size and fails if a pearl can't be reached or a growing fish can be trapped. Run it after every map change.

### Evolution

- **Always exactly three cards, pick one** (owner asked for a fixed number, 2026-12-23). Two random cards too often give no real choice.
- Four growth stages, so four picks a level. At least one simple boost and one special ability in every hand.
- Each fish has its own pool in `evolve.js`. A pool must fill three cards after any picks; `evolve.check.mjs` tries every order.
- Abilities last for the level. The fish regrows from small on the next one, so each run can go a different way.
- Must show on the body where possible: longer fins, brighter skin, a colour tint.

Risk to watch: in Maneater and deeeep.io, players complain that most evolutions are useless or that some animals are outclassed. Drop any card players avoid.

### Checked

A bot confirmed both crystals, the current, all four pearls, bites, stun, healing, eating a predator and the return to the start. It was full grown in 66 seconds with near-perfect play; the pace for a person is not known. A frame takes 2 to 4 ms at 2560 x 1440 on the development Mac. Not tested on a phone. The scripts in `bots/` ran from a scratch folder with `three` and `playwright-core` installed and the game in `map/`.

## Chapter 1: ten levels and the level map (2026-12-23)

The game is now a package, `games/inkfish2` (`@16bitink/inkfish2`, port 5204). The prototypes stay in `dev/` for reference.

| Level | Goal | Full size |
| --- | --- | --- |
| 1 First Light | Grow to size 3 | 3 |
| 2 The Small Door | Bring 3 little ones to the glowing coral | 3 |
| 3 Crystal Garden | Break 4 crystals | 4 |
| 4 The Long Current | Ride the current, break the golden crystal (size 4), enter the cave | 4 |
| 5 Ember Hunt | Eat 3 marked hunters | 4 |
| 6 Twin Islands | Grow to size 5 | 5 |
| 7 Lights Out | Wake 5 lantern flowers in the dark | 4 |
| 8 The Lost School | Bring 5 little ones to the glowing coral | 4 |
| 9 The Shadow | Escape a giant; break the golden crystal (size 3) and hide in the cave | 3 |
| 10 The Giant | Lure it into 3 crystals | 4 |

- Every level needs full size and its goal; the caves out of levels 4 and 9 only need their crystal broken. Neighbouring levels never share a goal type.
- Pearls are extras: 3 a level under water (4 in level 6), plus one in the air in each of the eight open levels, 39 in all. Found ones stay found.
- The level map is a sea you pan through. A new player starts in level 1; after that the game opens on the map, at the next level.
- Growth pace: the owner played it and it is fine. Don't change it without a reason.
- Cards: one aqua design for all, a painted icon for each ability, dots for how often it can still be taken.

### Finishing a level (owner's rules, 2026-12-24)

- When the goal is met the level is saved and a question always opens: Next level, Keep exploring, Level map. After "Keep exploring" a "Finish level" button stays at the bottom and opens the same question. Pearls found after that are saved at once.
- **Coral home:** the little ones are brought to a coral grove where they hide, not to a ring of light. It glows brighter with each one (`src/play/coral.ts`).
- **Caves between levels:** a level that ends with a way out ends in a cave shut by a golden crystal (`exit: true`), and the next level starts inside a cave (`fromCave: true`). The giant of level 9 is too big to follow. A test checks both sides.

### Sound (2026-12-24)

- `src/audio/sound.ts` is the one sound desk; `src/logic/soundbook.ts` lists every effect with its loudness. Audio starts on the first touch, click or key, and stops while the tab is hidden.
- Three music loops: `open` (day levels and the map), `deep` (caves and night), `chase` (level 9, and level 10 once the giant comes). Under water the music and thunder are muffled; a leap opens the sound up and swaps the water bed for wind.
- **What you hear and what others hear are two icons side by side (owner, 2026-12-29):** a loudspeaker and a microphone, always as icons, at the top right of the maps and in a round. Alone there is only the loudspeaker. Before, the microphone was at the bottom and "Sound on" a text at the top, and nobody knew what it switched off.
  - The loudspeaker opens sliders beside itself (`src/ui/soundPanel.ts`): Music, Effects, Story voices (only where the story speaks), Friends' voices (only in a room, with a mute button for each friend) and Mute all. The same rows are in the menus. The icon is crossed out only when nothing at all can be heard. M mutes all, V turns the microphone on or off.
  - Levels are in `src/logic/volumes.ts`, saved in `inkfish2:volumes`. Whoever had the old switch off keeps the game silent and hears friends.
  - iPhones ignore the volume of an audio element, so there friends go through the mixer (`src/net/speaker.ts`). Not tested on a real iPhone. Pictures and checks: `dev/bots/soundUi.mjs`.
- Everything is generated with ElevenLabs (flow "InkFish 2 sound"). `dev/audio/prep.py` trims, levels and loops the raw takes. The music is fetched only when needed, about 1 MB a track.
- **A stone door opens** with its own sound, `door`: three warm rising notes over rolling stone, so everybody in the room hears that it was right (owner, 2026-12-26). The plates before the last one hum (`lantern`).
- **The music calms** (owner's rule, 2026-12-24): high notes made the owner nervous, so all three tracks were made again from low pads, soft bass and low piano, slower and without bells, glass, harp or arpeggios. Almost nothing sounds above 1,000 Hz. Even the chase flows instead of pressing.
- The mix was set by measuring (`dev/bots/mix.mjs`), not by ear.

### Room and rock

- Rock is drawn and felt from the same outline. `src/levels/distance.ts` traces it once per level and measures true distances; the shaping formulas in `field.ts` only decide where rock is. Never use those formulas as a distance: where a cave meets open water they fall to almost nothing, and big fish hit an invisible wall (owner found one in level 6, 2026-12-24).
- `test/levelRules.ts` checks this for every level.

The noise that roughens the rock can leave loose chips off the tip of a ledge (owner's bug report, level 9, 2026-12-26). `dropCrumbs` in `src/levels/distance.ts` turns every loose bit under 0.6 square units into water, for what you see and for what you bump into, in the rock and in the wall behind it.

### Keyboard (2026-12-25, a player's request)

Arrows or W A S D swim, Space dashes, in the levels and with friends (`src/logic/keys.ts`, `src/play/controls.ts`). Keys go by their place on the board, so other layouts work. Let go and the fish stops; the mouse takes over again once it moves 40 px within 0.3 s, so a bump or a drift never steers. Keys are forgotten when their release cannot be heard: Cmd on a Mac, the right-click menu, another window or tab (`dev/bots/held.mjs`). On the ability cards arrows move, 1 to 3 pick.

### Fingers (2026-12-24)

- The controls of the first InkFish, with the same numbers (`src/logic/joystick.ts`): a thumbstick at the bottom left, Dash at the bottom right. Before this you dragged the fish, and the hand hid the sea.
- A thumb that lands anywhere in the 220 px corner has the stick until it lifts, however far it slides. A longer pull swims faster. Let go and the fish stops. The stick wins over a finger elsewhere, which still points the way.
- Dash acts as the finger lands. Browsers send no click for a second finger, so `button()` in `src/ui/dom.ts` handles that itself; Pause and the cards work with a thumb still on the stick.
- On touch screens Pause is at the top right, and messages and "Finish level" keep clear of both thumbs.
- `src/play/controls.ts` reads mouse and fingers. `SIZE=844x390 node dev/bots/touch.mjs` checks it with two fingers in an emulated phone. Not tried on a real phone.

### Pause menu (2026-12-24)

- The round button at the lower left (top right on touch screens), Esc or P. It also opens by itself when you leave the window or tab, so nobody is eaten while away.
- Resume, Start again, Level map; also the job, the pearls and the abilities by name. Leaving a level loses that visit, and the menu says so.
- After Resume nothing can bite for 1 second. It never opens over the start, the ability cards or the win.

### Mission pictures and the arrow (owner's idea, 2026-12-24)

- The pause menu shows the job as round pictures with a few words: what to find, where to take it, and what to eat while you still grow. `src/logic/mission.ts` holds the words.
- The pictures are close-ups of the game itself. `dev/bots/finds.mjs` takes them and `dev/art/finds.py` puts them in `src/art/finds`. A new biome or goal needs its own; a test fails while one is missing.
- At full size a bubble with the same picture always points the way, until the job is done (owner, 2026-12-26). It hides only when the thing is right beside you.
- While you still grow, it comes after 20 seconds without getting anywhere (`STUCK_AFTER`, was 60) and stays until the job moves on.
- The arrow follows the way you must swim, through caves and over roots (`src/levels/route.ts`), to the nearest thing. It never leads to something you are still too small for. It says nothing about pearls: those stay a secret.
- **In levels with flying animals it leads to the animals (owner, level 26, 2026-12-29)**, not to the bubble springs: right under the nearest one you can eat, then up at it, also while you are in the air (`hopsFor` in `src/logic/flyer.ts`). A spring only when all of them fly too high. `dev/bots/arrow.mjs` follows it until one is caught.
- `dev/bots/stuck.mjs 2 3 …` checks when the arrow comes, then swims only where it points and must get there.

### Jumping out of the water (all eight open levels, 2026-12-24)

- No new button. Swim up, or hold up at the surface, to hop out. Dash at the surface to leap high, even when you swim level; a dash up to 0.25 s after a hop still counts. While Dash recharges it gives a small hop. Only swimming along the surface keeps you in (made easier 2026-12-24, the owner found it hard). Rules in `src/logic/leap.ts`.
- Bigger fish leap higher. Hunters in the water cannot bite you in the air; the forest's Cloakjaw can (see below). A fish that lands on rock hops to the nearest water by itself, in under 4 seconds from the widest island. Lost little ones leap after you. The giant never leaves the water.
- Reasons to jump: gentle flyers (worth 3 meals, back after 9 seconds; at least 3, more in a wide level), a pearl above the water, and getting away from a hunter.
- A level gets a sky by setting `sky` in its data. Levels 7 and 9 are closed caves and stay without one.
- Four skies, two levels each, never the same twice in a row: sunset (1, 5), morning with two suns (2, 6), night with the ringed planet (3, 8), storm (4, 10). A level names its `weather`; `src/engine/skies.ts` holds the picture and the colours it throws on rock and water. The feature of a sky must sit low on the horizon: only the lower half of the picture is seen.
- Storm lightning is a second picture with the bolts, faded in for a moment. A high leap calls it, never more often than every 3 seconds, and it is off for players who ask for less motion.
- The sea is drawn as if through the glass of a tank: sky above the waterline, water below, from any camera (`src/engine/sky.ts`).
- The owner played level 1 and liked it (2026-12-24). Both ideas from then, a "High leap" card and lagoons behind a rock, are in chapter 2.

### Animals over the water (owner, 2026-12-26)

The owner's three points: the flyers were the same in every chapter, you could eat ones that looked bigger than you, and nothing hunted from the air.

| Chapter | Gentle flyer | Hunter of the air | How it strikes | How you get away | Levels |
|---|---|---|---|---|---|
| Reef | Sky ray | Skyspear | Dives straight down, up to 3 deep | Swim aside, or go deeper | 4, 6, 8 |
| Forest | Frillwing | Cloakjaw | Swoops in an arc, takes leapers and fish just under the surface | Go deeper, or move away from the spot | 12, 13, 16, 17 |
| Ice | Frostwing | Skimmer | Drags its jaw along the surface | Dive under it, or leap over; ice shelters you | 22, 26, 27, 28 |

- **Flyers follow the size rule.** Of every three, two are smaller than you right now and one is a meal after your next growth; that one has a red tinge (`src/logic/flyer.ts`). A flyer changes size only when it comes back or is out of sight.
- **A strike is fair** (`src/logic/raider.ts`): it circles, warns for 1.15 s with a growl, flaring cracks and a glowing spot, and for the last 0.5 s the spot stays where it is. A ring of light marks both moments. Then 5 s of rest. It never strikes through rock or ice, and never reaches deep water.
- It hunts small fish near the surface as well, so you can see how it strikes before it comes for you.
- Its size is just under full size for its level: clearly bigger than you until then, a meal worth 5 once you are full grown.
- Near the surface the camera shows more sky, so nothing comes from outside the picture.
- Not in the first levels of a chapter, not in chases and boss fights, and not in 14 and 23, which are hard enough.
- **Not flat** (owner, 2026-12-26): a photo on a sheet looked flat. Each animal now has a round body with the photo wrapped round it (`src/play/flierBodies.ts` holds its width from nose to tail), wings that bend, and light from the sky of the level (`src/play/wings.ts`). Close-ups: `dev/bots/wings.mjs`.
- **Too big means solid** (owner, 2026-12-26): you bounce off a flyer you cannot eat, and off a hunter while it circles or warns; it sways. The body and the wing roots are solid, wing tips only brush past. On its back you slide off over the tail. A strike still goes through you: it bites. Rules in `src/logic/bump.ts`, `src/play/bump.ts`; the bot leaps into them from below, above and the front.
- Pictures: `dev/art/fly`, cut by `prep.py`. No flyer may look like an insect: the first forest one did and was replaced. Bot: `dev/bots/flyers.mjs`.

### Fish and rock are solid (owner's bug report, 2026-12-24)

- **Who eats whom (owner, 2026-12-26):** what is no bigger than you is a meal, small fish and hunters alike. A hunter that can bite you is clearly bigger: at least 1.15 times your size in the reef, 1.25 in the forest, 1.1 in the ice (`LOOKS_BIGGER`), because hunters have slimmer fins and look smaller at the same number. A test checks every level.
- No fish swims through another: `src/logic/bodies.ts` treats each as a line from tail to nose with a thickness, and `src/play/apart.ts` moves those that touch apart; the smaller gives way more. Giants and eels do not give way. The little ones that follow you are left out.
- Hunters keep nose and tail out of rock and stop at whole crystals. The chapter 1 giant follows the open water of the canyon (`src/levels/lane.ts`). The bosses stay out of rock while they circle. In the chases (19, 29) the Old Eel and the Hailback dig (owner, 2026-12-26: they used to pass through the walls): the rock along their body goes, and the hole stays, with collision, small map and plants. You can swim back through it. Digging slows them, your head start for the next leap. Only digging head-on does, not brushing over the seabed. The floor under a bubble spring stays, and the arrow learns new ways through holes. Rules in `src/logic/bore.ts`, carving in `src/levels/distance.ts`; bot `dev/bots/dig.mjs`.
- `test/bodies.test.ts`; `dev/bots/play.mjs` reports `solid`: how deep hunters and giants got into rock, and how often fish were inside each other.

### Can I eat it? (2026-12-24)

- A fish too big to eat has a red edge and a red halo; small fish that are too big also glow less. When you outgrow it, it flashes and lights up (`src/play/sign.ts`). Eels always show red. Giants never do: it washed out their colours.
- Growing to a new size: a ring of light, bubbles, a sound, and one second of safety before the cards open (`src/play/bloom.ts`, `src/engine/ring.ts`). The bar pulses with every meal.

### Small fish flee (2026-12-24)

- Rules in `src/logic/flee.ts`: a fish that notices you darts off for less than a second, then needs a breath, so you always catch it. Each chapter has its own temper.
- Coming slowly or wearing the Leaf cloak brings you closer. The Lantern skin stops them fleeing.
- Early levels are the calmest. In the escape levels small fish hardly flee.
- Bots play the levels as well as before: the same time, bites and deaths within the usual spread.
- A fish that blocks a narrow shaft swims deeper for two seconds so you can pass (`src/logic/aside.ts`).

### Lantern crabs and stinging jellyfish (2026-12-26)

The idea of crabs and stings comes from InkFish 1. In levels 3 to 6 for now; `crabs` and `stingers` in a level place them.

- **Lantern crab** (levels 3, 5, 6): walks its stretch of seabed in stops and starts. The rules are in `src/logic/crab.ts`, the rest in `src/play/crabs.ts`.
  - One you can eat hides in its shell when you come near, for 1.6 seconds. Then it runs for 2.4 seconds and cannot hide: that is your moment. A dash cracks the closed shell. It is worth 3 points, and another one comes after 25 seconds, out of sight.
  - One you cannot eat raises its claws for 0.7 seconds, then pinches: one life. It is always at least 1.15 times your size, like a hunter, and becomes a meal later in the same level.
- **Stinging jellyfish** (levels 4, 5, 6): orange, with sparks, in front of the calm ones that hang behind. No life lost, but you cannot swim or dash for 1.1 seconds. A hunter that touches one is stunned for 5 seconds, so you can lead it there and get away, or eat it if it is up to 1.2 times your size. After a sting it is dark and harmless for 6 seconds. They hang outside the hunters' own paths, so only a chase brings a hunter to one.
- **Legs** (owner's wish, 2026-12-26): six real legs cut out of the picture, each with a hip and a knee (`src/logic/legs.ts`, `src/play/crabLegs.ts`). Steps follow the distance walked, so a foot on the ground does not slide, and each foot finds the seabed under it. Small crabs walk slower than big ones, or their legs would only flicker. `dev/bots/crabwalk.mjs` leaves pictures of the walk.
- **Picture:** one generated sheet, `dev/art/crab/crab.png`; `prep.py` beside it cuts the three bodies and the loose legs. The stinger is the reef's jellyfish model in the colour of danger.
- **Checks:** `test/crab.test.ts`, three rules in `test/levelRules.ts`, and `dev/bots/crabs.mjs`, which plays every case and leaves pictures.

### Hearts, bar and map (2026-12-24)

- All in the glass style of the buttons. Hearts are drawn (`.heart`), never a font's ♥, which differs per device. On small touch screens the map is a round lens around you; a tap shows the whole map.
- Dash is hidden while a panel or the cards are open.

### The giant of chapter 1 (2026-12-24)

Its own model, `reefback`: black armour with glowing orange cracks and a coral garden on its back. Source picture and Sculta file in `dev/art/reef`, stations in `dev/art/ice/prep.py`. Its teeth stand in the lower jaw.

### Rules for a level

- A level is plain data in `src/levels/chapter1.ts` and `chapter2.ts`; `chapters.ts` joins them.
- Every closed place opens by growing or by an ability, so random cards never trap anyone.
- Tunnels are at least 1.5 times as wide as a full-grown fish. Crystals must seal their tunnel.
- Caves blend where they meet (`JOIN` in `field.ts`). A hard join feels like a wall in open water.
- A fish held between two rocks slips round the corner (`slip` in `you.ts`).

### Checks

- `npx vitest run`: reach at every size and set of abilities, no traps, sealed crystals, no narrow necks.
- After `npx vite build`: `dev/bots/play.mjs 1 2 …` plays levels to the win, `snag.mjs` pushes a big fish into tunnel mouths, `leap.mjs` checks the jump rules in level 1, `leaps.mjs 1 2 …` checks jumping and landing everywhere in the levels named, `skies.mjs` pictures a leap under every sky, `pause.mjs` the pause menu, `mix.mjs` measures the loudness of every sound, `clicks.mjs` clicks through the game, `ice.mjs` checks breaking, sliding, icicles and freezing, `frost.mjs` checks the new rules of levels 24 to 30, `offline.mjs` lets chapter 2 fail to load or come late, `perf.mjs` times a frame, `shots.mjs` and `scenes.mjs` take pictures.

## Chapter 2: The Drowned Forest (levels 11 to 20, built 2026-12-24)

**Owner's rule: every chapter has its own biome, its own skills and its own fishes** (the one you play, the prey and the hunters). Never reuse another chapter's fish or an unchanged set of cards.

A flooded forest of giant trees: green water, bark and moss for rock, roots that shut pools in. You travel by leaping.

| Level | Goal | Full size | New here |
| --- | --- | --- | --- |
| 11 Green Door | Grow to size 3 | 3 | Leap over a root into a closed pool |
| 12 Over the Root | Wake a flower in each of 3 closed pools | 4 | Three pools, a taller root |
| 13 Bubble Springs | Catch 5 frillwings | 4 | Springs that throw you over the tallest root |
| 14 Eel Alley | Bring 4 little ones past the eel holes | 4 | Root eel: hides in a hole, its eyes glow before it strikes |
| 15 The Hollow Tree | Swim down inside a trunk to the golden crystal | 4 | Eels in the walls of a dark shaft |
| 16 Firefly Night | Wake 5 flowers | 4 | Darkness: only what you wake gives light |
| 17 Root Maze | Break 5 crystals | 5 | Wells you reach only from above |
| 18 The Flood | Wake 4 flowers | 4 | Every flower raises the water and opens the way to the next |
| 19 The Chase | Reach the cave behind the golden crystal | 3 | The Old Eel bores through roots, but slowly |
| 20 The Old Eel | Make it bite 3 root knots | 4 | Boss: it strikes where you were from its six holes |

- **Fishes:** the Skipper (you), the barkjaw (hunter), the root eel (and the Old Eel, the same model), and leaflets in three colours (prey). Models in `src/art/models`, sources in `dev/art/forest`.
- **Cards:** High leap, Skipping stone (jump again in the air), Splash dive (a hard landing stuns hunters), Bubble tail (dash sooner), Leaf cloak (hunters notice you later), Sky hunter (sky rays grow you more, caught from further), and Thick scales, the only one shared with chapter 1.
- **Skies:** `canopy` (11, 13, 15, 17), `fireflies` (12, 16, 19), `rain` (14, 18) and `moon` (20).
- **A biome is data.** `src/engine/biomes.ts` holds its pictures, colours, plants, fishes and card pool. A level names it with `biome`. Its pictures load in the background, so chapter 1 starts no slower.
- **New level parts:** `roots` (tapered rock), `walls` (a root you leap over; `need` is the size that clears it), `springs`, `eels` (holes, `old` for the boss), `rise` (how far each flower lifts the water).
- **Fair eels:** a hole sits in thick rock, never within 9 of the start, and faces open water. `test/oldEel.test.ts` checks that every root knot shelters you from at least 25 spots.
- **Never stranded:** after 3.5 seconds of hopping on dry rock you are put back where you leapt from.
- **The arrow over a root** leans the way a good leap leans, and points across the root while you are in the air.
- **How high a root may be:** `dev/bots/walls.mjs` leaps at every wall from many places and slants. At least a quarter of the tries must clear it, from both sides; under that it feels impossible. Two roots were lowered for this.
- The map has a page for each chapter, joined by a door that opens when level 10 is done.

## Chapter 3: The Frozen Sea (levels 21 to 30, built 2026-12-24)

A bright sea under ice, with an aurora over it. Ice is the new thing to play with: you break it, slide on it and drop it on hunters.

| Level | Goal | Full size | New here |
| --- | --- | --- | --- |
| 21 Ice Door | Grow to size 3 | 3 | Dash up through the ice; thicker ice needs a bigger fish |
| 22 The Long Slide | Wake 3 ice stars | 4 | Leap onto a frozen shelf, slide, dash to hop |
| 23 Falling Ice | Eat 3 marked fish that are too big for you | 4 | Lure them under icicles; a frozen fish can be eaten at any size |
| 24 Frozen Friends | Bring 4 little ones to the glowing coral | 4 | They are locked in ice; dash into a block to free one |
| 25 The Cold Deep | Break the golden crystal (size 4), enter the cave | 4 | Freezing water below, warm vents |
| 26 Geyser Field | Catch 5 frostwings | 4 | Geysers throw you up through the ice |
| 27 Crystal Shelves | Break 5 crystals | 5 | Long slides between closed pools |
| 28 The Great Thaw | Wake 4 ice stars | 4 | Each star melts the hard ice over the next sea |
| 29 Breaking Ice | Escape the Hailback into the cave (size 3) | 3 | The ice breaks behind you |
| 30 The Hailback | Knock the ice off its back 3 times | 4 | Boss: icicles freeze it, then you dash into it |

- **Fishes:** the Icebreaker (you), the frostjaw (hunter), and flurries in three colours (prey). Sources in `dev/art/ice`.
- **Cards:** Ice horn (breaks ice and crystal one size sooner), Slick belly (slide faster, hop higher), Cold burst (your dash freezes hunters close by), Warm heart (a lost life grows back every 25 seconds), Winter coat (safe for longer after a bite), Long dash, and Thick scales, shared by every chapter.
- **Skies:** `aurora` (21, 23, 27, 30), `halo` (22, 26), a low sun with an ice ring, `snowstorm` (24, 29) and `comet` (25, 28).
- **Ice** (`ice` in a level): a stretch of water from `from` to `to`, in pieces. `need` is the size that breaks it, by a dash up or a hard landing. 9 never breaks: it is a floor to slide on. Slow swimming never breaks ice. Rules in `src/logic/ice.ts`.
- **Sliding:** steering is weak on ice, and landing on it always recharges Dash, so there is always a hop off. After 12 seconds on the ice you are put back in the water.
- **Icicles** (`icicles`): shake for half a second when something swims below, fall, and grow back after 8 seconds. A hunter is frozen for 6 seconds; you lose a life if you stay below. The tip glows and flares as it shakes, so you see it coming.
- **Frozen little ones** (`frozen` on a fry goal): each sits in a block of ice that only a dash breaks.
- **Cold water** (`cold` in a level): below that depth you freeze in 14 seconds, then lose a life and get some time back. A vent within 5 units warms you in under 2 seconds. Frost creeps in from the edge of the screen. A test checks that a vent is always in reach. Rules in `src/logic/cold.ts`.
- **Thaw** (`thaw: 2` on a stretch of ice): it melts when the second star wakes. Such ice never breaks before that, so `need` does not matter.
- **The Hailback** (`src/play/hailback.ts`, `src/logic/hailback.ts`): it circles, glows, then charges in a straight line. It stops aiming 0.35 seconds before it goes. An icicle it passes under freezes it for 7 seconds. Only a dash hurts it. It is never killed: without its ice it calms down and swims along with you.
- **Blunt heads:** the photo is laid on from the side, so a flat forehead smears. `blunt` on a species folds the photo back over the front.
- **Wide walls:** `wide` on a wall is half the length of the shelf on top of it. `walls.mjs` leaps at these too.
- Clear ice around a frozen hunter uses no picture, because every chapter makes it and chapter 3's pictures load later.

## Chapter 4: The Sunken City (levels 31 to 40, built 2026-12-26)

The ruins of a lost city: streets and towers above, halls and vaults two or three floors deep below. The owner asked for bigger maps and more secrets and caves than chapter 3. The maps are over 1.5 times as big, with more than twice the rooms, and every level has 3 to 5 secret rooms (`test/chapter4.test.ts` checks all three).

| Level | Goal | Full size | New here |
| --- | --- | --- | --- |
| 31 The Sunken Gate | Grow to size 3 | 3 | Plates, stone doors, cracked walls |
| 32 City of Lamps | Wake 5 lotus lamps | 4 | Three quarters, each with its own halls |
| 33 The Stone Hunters | Eat 4 marked statues | 4 | Statues that wake |
| 34 Lost Below | Bring 5 little ones to the coral | 4 | You start in the middle of the map |
| 35 The Treasure Halls | Find 5 golden treasures | 4 | A palace with two floors; 2 treasures and most pearls behind cracked walls |
| 36 The Flooded Tunnels | Break the golden crystal, enter the cave | 4 | Three floors, tunnels with currents |
| 37 Eight Crystals | Break 8 crystals | 5 | The biggest map |
| 38 Kites over the City | Catch 6 kitefins | 4 | Springs between towers |
| 39 The Warden Wakes | Escape into the cave (size 3) | 3 | It breaks through every tower |
| 40 The Warden | Drop a stone on its back 3 times | 4 | Boss |

- **Fishes:** the Gildfin (you), the Wardjaw (hunter), and amber fish in three colours (prey). Kitefins and the Stonewing fly above. Sources in `dev/art/city` and `dev/art/fly`.
- **Cards:** Stone breaker (`ram`, breaks crystal one size sooner), Echo sense (`echo`, shows cracks on the small map), Quiet fins (`hush`), Mirror scales (`mirror`, throws a bite back), Big gulp (`gulp`), Fast wake (`surge`), and Thick scales. Names and numbers are in `src/logic/evolve.ts`.
- **City stone:** `blocks` are walls and towers, `halls` are square rooms, `pillars` stand inside them. `rough` near 0 makes worked stone. `lit` is light that never goes out: without it the halls were too dark to see a hunter.
- **Secrets** (`secrets`): solid rock until a dash into the crack opens the room for good. A dash counts for 0.8 seconds after it slows down, so you need not judge the distance. The rules in `test/levelRules.ts` check that the room is hidden, that the crack is reachable and leads in, and that no wall is thin. A goal may lie in a secret; the arrow then points at the crack.
- **Stone doors** (`gates`): open for good when all their plates glow. When the goal lies behind one, the arrow points at a plate.
- **Statues** (`asleep` on a predator): wake at 5 units in plain sight, warn for 1.1 seconds, and go back to sleep at home. Rules in `src/logic/statue.ts`.
- **The Warden** (`src/play/warden.ts`): charges like the Hailback (shared code in `charger.ts`). A plate loosens the block above for 12 seconds, and it falls by itself when the Warden is below, so it is never a test of timing. It is not killed: it goes back to sleep.
- **Obelisks** end in a point. A round top on an upright pillar can look vulgar.

## How giants chase (changed 2026-12-26)

The owner played level 19 and found that the giant turned too fast for its size, and that there was no escape when it dug down above a pearl cave. Rules in `src/logic/chase.ts`:

- It gathers speed, needs 0.45 seconds to notice that you are behind it and 1.4 seconds to turn, and cannot bite in a turn. Every big fish also turns its body more slowly (`TURNS` in `fish.ts`).
- It never digs below the line of the seabed.
- In a side cave you are out of its sight. It backs off to 15 units behind you and waits, so the way out is always open.

## Play with friends (first version, 2026-12-24)

Up to 6 players in one sea, each on their own device. The Multiplayer side of the level map leads there. One player opens a room and sends the link or the 5-character code.

- **Modes:** the host picks one in the room (`src/party/modes.ts`).
- **A new room starts with Hunger Games** (owner's wish); the host can switch to Feast.
- **Maps (2026-12-26):** seven, in `src/party/maps.ts`; the host picks one in the room. Small and free, 140 wide: Coral Bowl, Root Hall (forest), Deep Trench. Medium, 190: Grand Reef, Frozen Fjord (ice). Large, 260: Coral Kingdom, Old Forest (forest). The owner asked for bigger ones twice (2026-12-25 and 2026-12-26); the second time every map kept its name and grew to the next size, with new islands, side caves and hunters. A map uses only rock, roots, caves, cracks, vents and crabs: currents, springs and ice are not in the shared sea.
- **Small fish are everywhere (owner, 2026-12-26):** they used to start at random, and a Feeding frenzy moved all of them to one place for good, so 29 to 72% of the places on a map had no fish or one, and up to 73% of all fish could be on one screen. Now a new fish comes where there is most room, counting its own kind first, and crowds that nobody sees are thinned out one fish at a time (`src/party/larder.ts`). A frenzy brings one fish in three. `test/wildlife.test.ts` keeps this for every map: under 12% bare places, under 30% on the fullest screen.
- **Lantern crabs and flying animals (owner, 2026-12-26):** the same ones as alone, moved by the host (`src/party/wildlife.ts`, drawn in `src/party/critters.ts`), 3 points each. A crab that is too big for you warns, then pinches: that costs a size like a hunter, but you stay where you are, and never a life. Flying animals have fixed sizes here, because friends differ in size; one that is too big is solid, you bounce off. The hunters of the air are only in the levels.
- **Who opens the bigger maps:** anyone in the room with the full game, not only the host. An owner could host anyway, so this gives nothing away, and a buyer who joins a friend still gets what they paid for. If they leave, the round goes on and the next one is on a small map. Each device says for itself whether it has the full game, as with the fishes.
- **Shapes:** only Coral Bowl is nearly symmetrical, and no map has an upright shaft or pillar in the middle, twin domes or a shaft that ends in a round hall: the owner saw that those outlines can look vulgar (2026-12-25). Look at the whole outline of a new map before it ships.
- **Pictures in the picker** are the real sea, photographed whole. After changing a map run `node dev/bots/mapPictures.mjs` (makes `src/art/maps/*.webp`, needs `cwebp`) and raise `VERSION` in `src/party/rules.ts`, because all devices must agree about the rock.
- After changing a map run `test/party.test.ts` and `dev/bots/maps.mjs` (pictures of all maps, the picker and the frame rate).
- **Feast:** 4 minutes. Eat smaller fish, grow through 5 sizes, most points win. A friend one size bigger can bite you: you come back a size smaller and safe for 4 seconds. Two hunters bite sizes 1 to 3; full size eats them. A golden pearl worth 5 points appears about every 20 seconds. The crack in the middle only lets sizes 1 to 3 through.
- **Hunger Games (owner's idea):** the last fish swimming wins. Three lives each. A bigger fish eats a smaller one from any side; of two the same size, the one that bites from behind wins (both look the same way, the biter is the one at the back). Friends cost a life, hunters and crabs only a size. Freezing water used to close in from both sides; the owner had it taken out (2026-12-26), so the whole sea stays open and more rounds end on time. Out means watching: the big button goes from fish to fish. If time runs out, lives count first, then points. Who comes in after 25 seconds watches until the next round; who walks away for 15 seconds is out.
- **Power-ups (owner, 2026-12-25):** five abilities of the main game float in bubbles, three at a time on a small map, four on a medium and five on a large one; a new one comes 11 seconds after one is taken. Quick tail, Strong jaws (one size up), Shock skin (stops the next bite and holds the biter for 2.5 s), Cold burst (your next dash freezes everybody near for 2 s), Leaf cloak (friends see you only from close by, hunters not at all). You hold one; a bite takes it away. No hook: the owner says it is not something a fish has. No ability cards either: choosing takes time you do not have. Numbers in `src/party/boosts.ts`.
- **Crown (owner likes it):** whoever has the most points wears it, from 8 points on. Biting them pays 6 extra. It shows over the fish, in the ranking and on the map.
- **Team bite (a trial, the owner is not sure it works):** with three or more fish swimming, two smaller ones that bite the same tail within 3 seconds take a size off it and get 4 points each. Then that tail is left alone for 7 seconds.
- **Events (owner's wish):** three of four in every round, at about 0:35, 1:35 and 2:35, 18 seconds each: Feeding frenzy (a third of the food in one place, all of it worth double), Lights out (dark, no names, no friends on the map), Pearl rain (5 pearls), Hungry hunters (faster, see further). `src/party/events.ts`.
- **Coming in during a round:** you go straight in. In Hunger Games you play if you come in the first 25 seconds, later you watch until the next round. In Feast you can always play. Who leaves a round and comes back has the lives they had left: the host knows the device by a random name kept in the browser (`inkfish2:device`), which only the host gets.
- **Signs:** ▲ after a friend's name means bigger than you, ▼ means a meal, nothing means the same size.
- **Fishes:** Ribbonfin for everybody, Skipper after level 10, Icebreaker after level 20, Gildfin after level 30. All swim the same, so a fish from a paid chapter gives no advantage. Each player gets a random colour out of eleven that nobody else in the room has, and can pick another free one in the room (owner's wish); a colour you picked is remembered. Seven bright colours, plus Blue, Teal, Lime and Plum (the owner missed a proper dark blue). A colour darker than half light also makes the fish darker and richer: without that, blue looked lavender under water. Deep colours have a lighter shade for names, dots and lamps (`light` in `PAINTS`). Tried and left out: dark red (too close to Red) and midnight blue (hard to see, unfair in Hunger Games). `node dev/bots/paints.mjs 1 11 21` photographs every colour in the real sea (dev server on 5204). A colour turns every hue of the fish together and pulls the near ones closer to it, so stripes, fins and eyes keep their contrast (`src/engine/dye.ts`); a flat tint made the fish one single colour, which the owner disliked.
- **Never paused:** the menu only covers your screen. The host may look at another tab. Leaving the round leads to the map and keeps you in the room; the round goes on, also without the host, and ends when nobody is left in it. If the host leaves the room, it closes.

### Network

- Browsers connect directly (WebRTC), all to the host. The host's browser runs the sea (`src/party/sea.ts`) and decides every bite; your own fish moves on your device at once. Why not a game server: nothing to run or pay for per round, and the same connections can carry voice and video later. Why not Trystero or PeerJS: by default they introduce players through servers of other people.
- `server/rooms.ts` only introduces two browsers. `pnpm dev` and `vite preview` include it. Rooms live in memory, so it needs one server instance.
- **Bites are fair (2026-12-25).** Players were eaten by hunters that had not reached them yet, for two reasons. The shape was wrong: a bite counted from a distance to the middle of the fish, so also well above and below it. And the host decided with its own newest positions, while your screen shows a hunter a little later. Now lips must touch the body (`reached` in `src/logic/bodies.ts`, also in the levels), and each device says which moment of the sea it had on its screen, so the host checks the hunter where that player saw it (`snap` in `sea.ts`). A friend bites with the whole head, on the biter's own screen; with only the lips, a small fish against a wall could never be caught.
- **You see what got you:** your fish goes into the mouth, the camera comes closer for 1.1 seconds, then you are back. Before this you were simply somewhere else.
- **Delay:** positions go out 30 times a second instead of 15 to 20, and everything is shown 80 ms late instead of 130. Each message has half of the small fish, and by turns the flying animals or the crabs. Frames were never the problem: a round keeps 60 a second with the processor slowed 6 times (`node dev/bots/slow.mjs`). `LAG=40 node dev/bots/eaten.mjs` photographs being eaten and measures how far away the hunter was.
- Everything that arrives is checked in `src/party/messages.ts`. Raise `VERSION` in `rules.ts` when messages change.
- **Voices** (owner, 2026-12-25): every player can turn on their microphone with the microphone icon beside the loudspeaker, in the menu, after a round, or with V. The first time in a room it says "Friends can't hear you. Tap to talk." It is always off at the start, and off again when you leave. The host's device gets everybody's voice and sends each friend one mix of the others (`src/net/mixer.ts`), so friends still connect only to the host and do not learn each other's address. The line for voices is part of the first connection; turning a microphone on only puts a track on it. Mute is per listener and done by the host's mix. A microphone sign shows who has it on, green while they talk; music and water step back then. The slider Friends' voices goes down to silence. In the phone apps you can only listen until the apps ask for the microphone (`src/net/mic.ts`). Test: `node dev/bots/voice.mjs`, with Chrome's pretend microphone. Not tested: Safari, real phones, echo from loudspeakers.
- **Sound of a guest (2026-12-25):** a player reported a friend without any sound in a round. In Chrome host and guest sound the same, so it was never reproduced. The likely cause is an iPhone: its silent switch mutes web games, and the voice player that every guest had running could take the place of the game's sound. Now the page says it plays media while you are in a room (`useAudio` in `src/net/desk.ts`), that player only runs while somebody else's microphone is on, and a touch restarts audio that stands still. To be confirmed on a real iPhone.
- Some networks block direct connections (sources say 15 to 20% of cases). A Cloudflare TURN key in `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` adds a relay for them.

### More modes to consider

1. **Big One:** one player is a giant, the others hide in the crack and the coral; whoever is caught becomes a giant too. Uses the map's hiding places.
2. **Pearl Run:** two teams bring golden pearls to their own coral; a bite makes you drop yours.
3. **Together against the giant:** all six against the boss of chapter 1, luring it into crystals.

### The Multiplayer screen (owner, 2026-12-26)

"For some reason the rest of interactions are in modal." So there are no windows before a round any more:

- The map has one switch: Single player | Multiplayer. Multiplayer is a map of its own (`party/crewMap.ts`), a lagoon where the whole crew swims.
- Levels for a team are pearls along the slope, because they come one after the other. The maps for Hunger Games and Feast have no order (owner), so they lie side by side as equal pictures, in a frame for each size: Small, Medium, Large (`party/mapBoard.ts`), and the crew waits under them. A map of the full game keeps its bright picture and has a small gold lock. The host taps, the others see what is picked.
- One panel at the bottom (`party/crewPanel.ts`): the crew, the mode, what is picked, and one main button. **The host can end a round for everybody (owner, 2026-12-29):** "Choose another level" (or map) in the menu of the round, and on the map after leaving a round. Friends come back to the map and are told why. Before, nobody could leave a level the team was stuck in. It turns over for your own fish (name, fish, colour) and for the room (voices, link, removing somebody, leaving).
- "Invite friends" opens the room quietly and shares the link. An invite link leads to the same screen with one Join button.
- **Single player keeps the room (owner, 2026-12-26):** you go back to your own levels without leaving. A bar in the corner (`party/roomBar.ts`) shows the room, says who comes in, has the microphone, and leads back. On the map a starting round takes you along. In a level it only calls you, and you go when you want (two taps, as the level ends). The crew sees "in a level" beside your name, and rounds go on without you. Only "Leave the room" (on the room's side of the panel), Exit and closing the page take you out. The end of a round and the pause menu never do: the owner pressed "Leave" there to leave the level and lost the party.
- "Got a code?" opens a small window to type it (`party/codeBox.ts`; owner's wish). Besides it, only the pause menu, the end of a round and the offer lie over the sea.
- `party/crewView.ts` decides what the panel says and what its buttons do. It is plain data with tests.

### Together: levels for friends (chapter 1, ten levels, 2026-12-27)

They lie in `coop/` and cannot be passed alone. Released as v1.2.0 on 2026-12-27. Levels 1 to 3 are free, 4 to 10 come with the full game.

**Owner's rule: real puzzles, not just levers, and every skill in a level unlocks something in it.**

| Level | What friends do | Skill and what it unlocks |
|---|---|---|
| 1 Two Plates | A plate each, then a pearl from a den of hunters | Sweet scent leads the hunters out while a friend goes in |
| 2 Small and Big | A tiny one goes through cracks, a big one clears the way | Stone breaker breaks the crystal that shuts the tiny one's cave |
| 3 The Bait | Pearls round a giant that never leaves them | Sweet scent makes the giant follow one friend |
| 4 Pass the Light | Bend a beam from fish to fish to a far lamp | Mirror scales carry it twice as far |
| 5 The Shy Ones | Drive little fish home from two sides | Sweet scent: they will not swim past hunters |
| 6 The Painted Wall | One sees the order of colours, the other touches the shells | Stone breaker, then a crystal two must push together |
| 7 Bring Them Home | Three pearls in three hiding places, carried to a shell | Sweet scent for the den, Mirror scales for the deep cave |
| 8 Two Ways | Two lanes that open each other's doors | Stone breaker opens the way below |
| 9 The Great Crash | Make the giant charge into crystals nobody can break | Sweet scent, waiting behind a crystal |
| 10 The Great Light | Light door, herding, then the boss | Sweet scent makes the boss crash, Mirror scales carry the light farther |

- **Full size everywhere (owner, 2026-12-27, v1.2.1):** besides its puzzle, every level needs the team to grow to size 5 (from version 19 on, each friend by themselves). A normal hunter (0.95) cannot bite size 4 or 5, so the guards of a den are bigger (`GUARD_SIZE` 1.5). Levels with guards have no other hunters.
- **Sweet scent:** guards on a scent bite only the sweet fish, hunt together and follow the trail up to 56 units from home. They swim 4.3 a second, a player 6.6. In a den or tunnel they count as slimmer, or they would get stuck.
- **Own look:** a level for friends is a pair of pearls in two colours, with its name under it. The map for one player shows the next one with its picture and the fish it wins, as a reason to invite somebody.
- **Skills, not roles (owner):** no role is picked in a menu. Skills float in bubbles in the level. Each fish has one at a time, and a skill somebody has is gone for the others (with five or six players two may share it). To swap, stay at another one for 1.2 seconds; the old one goes back to where it was found.
- **Forgiving:** the giant sees stars for 8 seconds after a crash. The little ones flee together and slide along rock and the surface, so they cannot be scattered or pinned. A held door never shuts on a bubbled friend. Whoever is left alone gets easier doors.
- **Fishes by progress (owner):** the colour is free to choose. As in the levels alone, the boss of each chapter opens the next fish (2026-12-27): Skipper with level 10, Icebreaker with 20, Gildfin with 30. They count for each player alone. A fish won in the levels alone is open in Together too (2026-12-27); one won in Together opens only there.
- **Each fish grows by itself (owner, released 2027-01-01 in v1.11.0):** only what you eat makes you bigger; the goal is what the team shares. Until version 18 the whole team grew with every bite. Somebody who joins late starts at the size of the smallest friend. A caught fish waits in a bubble until a friend pops it; the level is lost only when all are caught at once.
- The code: `locks.ts` (doors and crystals), `light.ts`, `wall.ts`, `herd.ts`, `carry.ts` (pearls), `scent.ts` (hunters that follow), `giant.ts`, `puzzleScene.ts` (what you see of them).
- **A boss ends every chapter for friends (owner, 2026-12-27).** Chapter 1: the **Moonback** in level 10 (`boss.ts` the rules, `bossScene.ts` what you see), a pale gentle giant under a crust of dark crystal. It is set free, not beaten. Three rounds, each trickier than the last (`TRIALS`; the owner found three equal rounds too easy, 2026-12-27): it charges into a crystal, light goes to the crack, two push the loose piece off. **Made new on 2026-12-29:** the owner failed with two different friends and did not see what to do. The old rounds needed a chain of two friends within 20 seconds, an unseen reach of 13, and lamps that could be far away. Now:
  - Round 1: one crash, then two push. Round 2: one crash, one lamp, one friend stands between it and the Moonback, then two push. Round 3: one crash, two lamps with a friend for each, then a push from both sides.
  - Once it has crashed it lies still until they are done. No time limit, nothing is lost.
  - Six lamps along the surface; only those nearest to where it lies light up (`lampsFor`), so every place can be solved. A test tries them all.
  - **Signs in the sea** (`bossHints.ts`, `signs.ts`): a ring with words at the place to be ("Hide here", "Stand in the light", "Push here"), pointing from the edge of the screen when it is out of sight, gold once somebody is there. The first door gets them after 40 seconds without progress, and says when Mirror scales are missing. After each piece it is 9% faster and its crystals grow back.
- **Level 9 uses the giant as a tool (2026-12-27):** it breaks two crystals with pearls and the lid of a shaft with a lamp in it. That light opens the door to the shell, and the pearls are carried there through the deep caves. **Rule:** the last levels of a chapter combine its puzzles, never one trick three times.
- **Losing to a boss costs one round:** when all are caught it lets them go at the edge of its bay, and the pieces that are off stay off. This only counts once the doors before it are open.
- The Moonback's picture, stations and Sculta file lie in `dev/art/coop`. Its pictures load only with its level.
- Checks: `test/coop.test.ts`, `test/coopLevels.test.ts`, `test/crewView.test.ts`, and `dev/bots/together.mjs` (two browsers play the levels by swimming; `dev/bots/many.sh 1 4 5` plays several at once). After changing a level, run `dev/bots/mapPictures.mjs` with its id.

### Together, chapter 2: the Drowned Forest (levels 11 to 20, started 2026-12-27)

Pools between roots so tall that no plain leap clears them. Friends get each other over. All ten come with the full game. Levels 11 to 13 released 2026-12-27 in v1.5.0 (owner), 14 and 15 on 2026-12-28 in v1.6.0; 16 to 20 the same day in v1.7.0.

| Level | What friends do | Skill and what it unlocks | State |
|---|---|---|---|
| 11 The Breathing Roots | Springs blow only while a friend stays at their plate: one holds, one rides over and helps from there. Then a closed pool with the pearl of the door | none | built |
| 12 The Heavy Seed | A seed only moves when two carry it. The first sinks and must be lifted, the second floats and must be taken down | Stone breaker opens the shaft | built |
| 13 Over the Roots | One leaps over and wakes the spring for the other, twice. The breaker is let into the closed pool | High leap gets over, Stone breaker gets the pearl | built |
| 14 The Night Garden | Night buds open only in lantern light, and only a friend without it can wake them. Some hang above the water (one shines, one leaps), one sleeps in a room whose door the lantern holds while it shines through a gap | Lantern glow opens the buds | released in v1.6.0 |
| 15 The Biting Roots | Root eels strike across narrow passages. While somebody sweet is within 13, they want nobody else, through rock too: one keeps level in the tunnel beside, the other fetches the pearl. (A pearl and not a seed: a seed needs both of a pair) | Sweet scent holds the eels | released in v1.6.0 |
| 16 The Tall Trunk | The picture of the shells is in two halves, one behind the tall root. Each shows every other colour, so both have to tell the other (after We Were Here and Keep Talking). The second time the shells are on both sides too | High leap reaches the far half | released in v1.7.0 |
| 17 The Seed Ferry | A spring blows so hard that nobody gets down its shaft, but two with a great seed are heavy enough. Laid down, the seed stops the spring. In the first shaft lies the next seed, which stops the second and wakes the spring at the root (one object with several uses, after It Takes Two) | Stone breaker frees the first seed | released in v1.7.0 |
| 18 The Long Night | Glowflies follow the lantern but go near no hunter and no eel. One leads them, the other keeps the way free: alone at first, then past a den, then past eels from the tunnel beside | Lantern glow leads, Sweet scent clears the way | released in v1.7.0 |
| 19 Roots and Light | All of the chapter: light through two gaps in a root that only the leaper gets behind, a seed that stops a shaft and wakes a spring, a picture in two halves behind both | High leap and Lantern glow | released in v1.7.0 |
| 20 The Lost Light | The boss, the **Duskmane**, a gentle giant that lost its light and follows any lantern. Round 1: the lantern leads it while the friend wakes three buds on its back from behind. Round 2: lead it over a spring while the friend holds the plate, then push its old roots off from both sides. Round 3: throw it up again and carry the great seed to it. Its prize is Icebreaker | Lantern glow is the bait and opens the buds | released in v1.7.0 |

- **What the bot's playtest changed (2026-12-28):** the split picture stays for 30 seconds after the last look, or two who both dive for shells lose it. A great seed over a blowing shaft is carried up, so it never falls in by itself. Buds over the water must be in reach at the size a level begins with. Light from a full-grown fish must reach every bud.
- Replaced: "light over the tall roots" for level 18. Friends would have had to hang in the air at the same moment, and co-op levels have no timing tests.
- **Nobody can be trapped:** a spring blows by itself when friends are beside it and nobody is left in any pool that has a plate for it. Whoever is alone finds all springs awake and seeds light. In level 13 the springs that lead back always blow.
- **Tall roots** end between what a full-grown fish can leap and what a spring throws (tests check it). High leap for friends is worth three High leap cards.
- The code: `coop/chapter2.ts` (levels), `breath.ts` (springs), `seed.ts`, `buds.ts` + `budScene.ts`, `rootEels.ts` + `eelScene.ts` (numbers shared with the levels alone in `logic/eel.ts`), `forestScene.ts` (what you see). The map for friends has a page for each chapter, joined by a door. v1.5.0 has rooms version 15; levels 14 and up need 16, levels 16 and up need 17. `wall.ts` (`also`), `seed.ts` (stoppers), `herd.ts` (`follows`), `dusk.ts` + `duskScene.ts` are the second half. The Duskmane's picture, stations and Sculta file lie in `dev/art/coop`.
- Checks: `test/coopForest.test.ts`, `test/coopForestEnd.test.ts` and `dev/bots/many.sh 11 12`, two levels at a time (more browsers stall at the start). `ROOTS=1` also tries plain leaps at every tall root.

### Hunt: the first thing friends play (owner, released 2027-01-01 in v1.11.0)

The owner played with friends on several calls: the game was too much about puzzles, and could not be finished without a microphone. People talked about other things, and the game stood still. So:

- **Hunt** is a mode of its own, the first one and the one chosen at the start. What was called Together is now called **Puzzles**. No doors, skills or order, and nothing that has to be said.
- **The point:** predators keep the small fish of the sea for themselves. Each has a feeding ground. Drive one off, and its fish are yours to eat. The hunt is won when all are gone. Each fish grows only from what it eats itself.

The owner did not understand the first version (2027-01-01): hunters fled from two friends, and small fish ate bigger ones. The rules now follow the real world:

- **Predators always attack**, whoever comes near and is smaller, one friend at a time. **Bigger eats smaller, without exceptions.** They see only what is before them.
- **Hunting together:** it chases one of you, and the other bites its tail. Then it turns on the one who bit. A bigger fish bites harder, so it pays to eat in between. For 2 seconds after a bite it thrashes, and nobody gets at the tail.
- **Health:** nothing shrinks from a bite. Whatever is hurt shows a bar over its head (`play/health.ts`). The same for every boss: for friends, in the levels alone and in the open sea. With nothing left it gives up and swims off; no blood, no body.
- **Eaten is eaten, no bubble:** you watch a friend for 8 seconds, and come back at the start as small as you began. If everybody is eaten before the first is back, the hunt is lost. Freezing counts the same. The puzzles keep the bubble, because their doors need everybody.

| Hunt | What is there | |
|---|---|---|
| 1 The Hungry Reef | Four predators, each bigger than the last | free |
| 2 The Last Ember | The same in freezing water: near a friend or the ember you stay warm | free |
| 3 Faster Than You | Catch 4 darts; one predator is about | free |
| 4 The Giant's Tail | One giant | full game |
| 5 The Coldest Night | A giant and two predators in freezing water | full game |
| 6 Bait for the Sky | Catch 3 flying animals; one predator is about | full game |
| 7 The Snap Flowers | Catch 4 thornfish | full game |
| 8 The Bait Ball | Eat 3 shoals; one predator is about | full game |
| 9 Two Ways Out | Catch 4 spongefish; one predator is about | full game |
| 10 The Warden | The boss of the chapter; it calls two predators for help | full game |

**Hunts for food (the owner's three ideas, 2027-01-01).** One idea for each hunt, and the goal is a number of catches. Everybody near a catch eats.

- **Darts** are faster than anybody, and slip past the mouth of a friend alone. With friends on two sides of it a dart does not know where to go: it slows down and can be bitten. Somebody who plays alone can tire one out.
- **Flying animals** circle low over the water and dive for small fish near the surface. Small fish swim from friends, so come from below to drive them up. It sits on the water for 3.4 seconds to eat and sees only ahead: get it from behind or below. It climbs out of reach when a friend waits right under it.
- **Thornfish** are too spiny to bite. A snap flower does not mind: drive one in, then eat it out within 14 seconds. An empty flower takes a friend just as well, and that counts as being eaten.
- **Shoals** (hunt 8) are hunted as dolphins do it. A shoal flees from friends and dives when it can. Driven up from below it is packed under the surface. It stays there while somebody is below it, and the others eat. After a bite your mouth is full for 4.5 seconds, so friends take turns. Six bites finish a shoal.
- **Spongefish** (hunt 9) are hunted as a grouper and a moray eel do it. Each has two sponges. Come to the one it hides in, and it bolts to the other. With a friend at both it has nowhere to go. Somebody who plays alone can tire it out in three bolts.
- **The Warden** (hunt 10) has armour that no tooth gets through. Lead it into a crystal, and everybody can bite while it is dazed. At two thirds and at one third of its health a predator comes to help it. The bots needed about a minute and a half.
- The code: `coop/quarry.ts` (all rules), `shoal.ts`, `hiders.ts`, `quarryScene.ts`, `shoalScene.ts`, `test/quarry.test.ts`, `test/chapterEnd.test.ts`, `dev/bots/quarry.mjs 3`, `6`, `7`, `8`, `9` or `10`. The Warden is `giant.tough` in `hunts.ts`. The flower: `dev/art/hunt/` (one generated photo with both states, `prep.py`).
- Hunts 3, 6, 8 and 9 have one predator each (the owner asked for it in 3 and 6). It is a danger, not the goal: the hunt is won with the catches, and it can be driven off for peace.

Three hunts are free (owner), and they come first. The first chapter of ten is complete.

**Predators eat small fish too (owner).** With no friend to chase, a predator goes for a small fish about every 9 seconds. The fish flee, a little slower than it swims. While it swallows (3 seconds) it cannot bite, and its tail is open. A friend it can see always comes first, eating does not heal it, and a new small fish appears elsewhere. Giants leave small fish alone. The code: `SNACKS` in `coop/pack.ts`, `SCATTER` in `party/sea.ts`.

- **Map:** pairs of pearls along a way, like the puzzles (owner). They do not have to be played in order.
- **No light in the middle (owner):** the pearl that grew brighter with each catch is gone. Only the ember stays, because it warms.
- **No light portals (owner):** nothing in the game is magic. Ways out, nests and gates are air bubbles rising from the seabed now (`makeSeep` in `engine/things.ts`), in every mode.
- **Cold:** within 5 of a friend (it holds up to 6.5) both are warm. Alone in deep water you freeze in 14 seconds.
- The code: `coop/hunts.ts` (the levels), `pack.ts` (predators and their grounds), `wounds.ts` (tails and health), `giant.ts` (how they chase), `huddle.ts` (warmth), `huntScene.ts`, `huddleScene.ts`, `ember.ts`. Rooms version 19.
- Checks: `test/hunts.test.ts` and `node dev/bots/hunts.mjs 1`, `2`, `4` or `5` (`EATEN=1`: one is eaten first). In a simulation with 2, 3 and 5 friends one of the first hunts took about 2 to 3 minutes, and crews that ate in between were faster.
- **Known:** who is eaten can leave the round and join again to skip the pause, and then comes back at the size of the smallest friend. Found in review, left as it is.
- Hunts and puzzles are counted apart: winning a hunt opens no puzzle levels (`test/keeperWins.test.ts`).
- **For the owner to judge:** is it clear what to do without a word? Is the pause of 8 seconds right? Is the giant fair? Only bots have played this so far, and only two at a time.

**Your name and look travel with your account (owner, 2027-01-01).** Name, fish and colour were kept on the device only, so a new device gave a random name and colour. They are part of the account save now (`party/me.ts`). Each has the time it was chosen, and the last choice wins. The name and colour the game gives count as time 0, so they never replace a chosen one, and they are kept, so a guest stays the same fish. Checks: `test/me.test.ts`, `dev/bots/identity.mjs`.

**One rule for fishes in every mode with friends (owner, 2027-01-01).** A fish is won from the boss of its chapter, alone (full game) or in Puzzles, and is then yours in Hunt, Puzzles, Feast and Hunger Games alike. You have one chosen fish for all of them. Before, Feast and Hunger Games knew only the fishes won alone. The test switch that opens all levels (`DEV_ALL_LEVELS`, `?all`) opens no fish any more. Check: `dev/bots/fishes.mjs`.

**Ready instead of Start (owner, 2027-01-01, all modes with friends)**

- Everybody presses Ready, the host too, and the round starts with the last one. The host only picks what is played. Pressing again takes it back.
- When something else is picked, everybody is asked again. Friends in a level of their own are not waited for. Who is still missing stands under the buttons.
- The same button is on the result screen. After a win it is for the next level or hunt; the host can pick the same one again.
- The code: `party/ready.ts`, `party/keeper.ts`, `test/ready.test.ts`.

**Puzzles without a microphone**

- While a friend looks at a painted wall, the next shell glows. Another shell costs nothing, and what was touched stays when the friend looks away.
- When a team gets nowhere for 25 seconds, signs show where somebody should be (`coop/help.ts`, `test/help.test.ts`). They go with the next bit of progress.
- Open: the bot of level 6 sometimes failed at the second wall, in v1.10.0 too. The cause was not found.

### Team-building activities as levels (researched 2026-12-31)

Which activities from team-building days would work in Together. **Owner's direction (2026-12-31): one goal the whole team wants, and hunting and surviving together, rather than puzzles for their own sake.** So an activity is only a way of needing each other; the goal is always something the team hunts, saves or brings home.

Start with activities for two. Two is the only number of players tried by people so far, and what works for two can be widened to six.

| Activity | In the sea | Works for two | State |
|---|---|---|---|
| Huddle for warmth | Alone you freeze, together you are warm | yes | built, hunts 2 and 5 |
| Bull ring (carry a ball on strings) | Two fish carry a great egg home on two strands while hunters want it | yes | idea; needs rope physics |
| Minefield (guide a blindfolded friend) | One sees the hunters in the dark, the other has to get past them | yes | idea; needs a "look here" sign, because microphones start off |
| Pipeline (pass a ball along) | A pearl rolls home over shells that the friends hold in turn | yes | idea; needs rolling physics |
| Electric maze | Find the safe way through stinging jellyfish and remember it for each other | yes | idea |
| Human knot, Keypunch | | better with four or more | later |

- **We have some already:** blind drawing (levels 6 and 16), guiding somebody who cannot see (12), crossing a canyon with too little (11 and 13), herding (5).
- **Left out:** Helium Stick and skipping ropes (timing), trust falls (one only waits), Two Truths and a Lie, towers of marshmallows.
- **What studies say:** in co-op games played by 60 children, shared goals and shared puzzles made up about 61% of the moments when players worked out a plan together, characters and animations got the most laughs, and waiting or being in each other's way was what they disliked ([El-Nasr and others, 2010](https://attachments.are.na/9765135/43d45685fb1bc5e05790c0df61c17d73.pdf?1607072821)). Teams that played a video game together did about 20% better at their next task than teams in a goal-setting workshop ([Keith and others, 2018](https://scholarsarchive.byu.edu/facpub/9346/); only the abstract was read). Neither tested InkFish 2.
- **A session of 30 minutes for a team:** join, Together 1 to 3 (free), talk about it, play one again for a better time, a round of Feast, the funniest moment. The last screen could add friendly facts about the team and "faster than last time". A page about team building can come later; a price or a dashboard for companies only when somebody asks. First try it with three to six people.

### Links that stay open (owner's idea, 2026-12-24)

- A link works after its host has left. Whoever opens it then opens the room again and can swim alone in Feast until somebody comes. The host can get a browser message: "Somebody is in your InkFish 2 room".
- **Three days:** messages come for 72 hours after the host last opened the room. X shows a post in its main feed for 48 hours at most (`MAX_POST_AGE` in X's published code), and half of a post's views come within the first hour or so. The third day is for profiles, reposts and other time zones. After that a link that somebody used, or whose host asked for messages, still works without them and is forgotten after 60 days. A link nobody used goes after the three days.
- **Against abuse:** limits per address (a whole IPv6 network counts as one), 60 new links a day each, 5 waiting guests per room from one address, and a cap on memory (`test/abuse.test.ts`). A removed player can come back by clearing their browser; closing the link is what really shuts them out.
- At most one message in 10 minutes, and 20 until the host comes back. The text is fixed, so a stranger can't write into it.
- An iPhone only gets messages when the game is on its Home Screen. The game says so.
- The host can remove a player (two taps); that device stays out of the room. The host can also close the link for good.
- `server/links.ts` (rules and a store in memory), `server/push.ts`, `apps/web/src/lib/db/roomLink*.ts` (the site's store), `apps/web/public/push-sw.js`. Both stores run the same tests.
- Players in a room can see each other's network address; that is how direct connections work.

### Checks

`test/party.test.ts`, `test/hunger.test.ts`, `test/wildlife.test.ts`, `test/rooms.test.ts`, `dev/bots/wildparty.mjs` (crabs and flying animals in two browsers, MAP and LAG), and `dev/bots/party.mjs` (MODE=hunger for the Hunger Games, PLAYERS=6, LAG=150 for a bad connection, OWNED=1 for the other fishes, SIZE and TOUCH for phones). Power-ups, crown, team bites, events and the keyboard: `test/boosts.test.ts`, `test/keys.test.ts` and `dev/bots/boosts.mjs`. `dev/bots/links.mjs` leaves a room and comes back to it, with a real browser message (needs the internet).

## The open sea (released 2026-12-28, v1.8.0)

One fish that is kept for good, on one long map without levels. The owner asked for it on 2026-12-28. It is a part of the **full game only** (owner, 2026-12-28). It is a card on the map for one player (`map/seaCard.ts`), with a picture, the size of your fish and "Play": owners swim out, everybody else sees "Full game" on it and gets the offer, and where nothing may be sold it is left out. It is no side of the switch, because a tab must not start a game, and it is for one player (owner, 2026-12-28). The map moves the chosen level clear of the cards on every screen (`map/clear.ts`). Its code is only fetched when an owner goes there. The site counts visits as the level `open-sea` (number 200). Bot: `dev/bots/seaDoor.mjs`. In `pnpm dev`, `?sea` goes straight there.

- **Map:** 1408 wide, five times the largest map for friends (it began at 640; the owner asked for more on 2026-12-28). Four regions side by side: the Glowing Reef, the Drowned Forest, the Frozen Sea and the Sunken City. A mountain stands between any two, and a dark passage leads through it, shut by a crystal that breaks at size 5, 6 and 7. The rock and the backdrop change there, where nobody sees it. The two far regions are drawn for the open sea alone (`farSea.ts`), wide enough for big fish.
- **Fish have the size of their place, not yours (owner, 2026-12-28):** `AREAS` lists 18 named areas with the sizes that swim there, from the Nursery (0.17 to 0.32) to the Throne Room (1.8 to 2.2). You choose where to eat. A meal is worth more the bigger it is, so tiny fish hardly feed a big one. Entering an area says its name and whether its fish suit you. Big-fish water holds fewer fish, or they stand like a wall.
- **Room in the Sunken City (owner, 2026-12-28: the fish there had no place to swim):** its halls and tunnels are a third higher (the sea now goes down to -66), its fish smaller (1.35 to 2.2 instead of 1.5 to 2.6) and fewer. A test asks for halls at least six fish sizes high. Saves are version 3: the drawn map of an older fish moves up two rows.
- **Bites do not pull you (owner, 2026-12-28):** in a level a bite throws you at your prey. With a big mouth that never stops, so in the open sea you only go where you steer, and small bites do not stop or shake the picture.
- **Growing:** 12 sizes. The camera steps back as you grow. An eaten fish is replaced after a while (`SUPPLY`).
- **You stop growing, for one clear reason, and do something about it (owner, 2026-12-28; `limits.ts`):** he reached the third sea far too big for it and ate everything. Your body can only get so big: size 3 at first, then 5, 7, 9 and 12, one step for every giant you wake. Its light changes your body (a mutation), and the next part of the bar opens, empty: you fill it by eating. Nothing is stored up at the limit and the giant gives no size (owner, same day: he reached the new size at once and saw no progress). The first new size breaks the crystal to the next sea. The limit is the same everywhere. A first version also had a limit for each sea; the owner turned it down, because a little to the left he could not grow and a little to the right he could. At the limit the bar turns gold, the part still shut is striped, the tag says "Max for now", and the goal line names the giant. Each thing is said once, in one place. Bot: `seaLimit.mjs`.
- **Wide seas:** the maps are drawn on a plan and laid out by `wide.ts`: 320, 512, 640, 704 and 768 wide, each larger than the one before.
- **What there is to do:** 24 crystals open deep water at sizes 3 to 8 (each in the middle of its tunnel, or small fish slip past), 31 pearls (16 behind cracked walls), one story in each region and stone hunters that sleep among the statues of the city.
- **Living sea:** hunters chase and eat small fish (`logic/foodChain.ts`), are calm after a meal, and lose it to you for double points. Small fish swim in shoals and take fright together. Nothing appears or vanishes inside the picture (owner, 2026-12-28); newcomers swim in from beyond the edge, only from water that is open to you.
- **Giants (`lairs.ts`, `giants.ts`, `fights/`):** one in each region, asleep. Stay in its ring of light to wake it, swim away to end the fight; losing costs nothing. The owner found the first fights all the same (2026-12-28), so each has its own thing to do:
  - Reef Giant (from size 3): lure its charge into the crystals. Gift: a roar with your dash.
  - Old Eel (5): its head strikes from one hole while its glowing tail hangs out of another. Bite the tail three times; it pulls away more often each round. Gift: pearls and hollow walls on the map.
  - Hailback (7): it glides to and fro. Ride along over its back and knock off five lumps of ice; after each it shakes, and the icicles over you fall. Gift: two lives.
  - Warden (9): it sucks the water in, and you with it. Touch a plate to loosen a stone, and it swallows the stone, three times. Gift: Ruler of the Sea.
  - **Farewell (`farewell.ts`):** a beaten giant shakes itself, bows to you, swims off slowly and turns into light from the tail on, and the light flows to you. Before, it hung still for seconds, shrank and vanished.
- **Sea book (`book.ts`, from the pause menu):** 70 pages for 18 sights and 4 gates (generated pictures, `dev/art/sights`), small fish, rare and night fish, hunters, giants and the rest. A page not found yet says where to look.
- **Events (`events.ts`):** pearl rain, a golden shoal, a feeding frenzy with double meals. The first after 45 s, then every 80 to 140 s. Missing one costs nothing. 18 golden pearls fall in a rain (the owner found more too many). Catch 6 and you get a life back, and the nearest thing you have not found shows as a big gold dot on the map: only growth points meant nothing to a full-grown fish (owner, 2026-12-28). A full-grown fish gets no feeding frenzy.
- **Day and night (`logic/day.ts`):** a day is 8 minutes. At night the sky and the water change and one other fish comes out in each region.
- **Ancient gates (`gates.ts`, data in `sights.ts`):** one in each region, instead of the Moonbacks that carried you (owner, 2026-12-28). A gate sleeps until you find its three rune stones in the same region. The map shows the gate of the region you are in, and once you were there, its stones in the gate's colour. All can be had at the size at which the region opens. Between gates that are awake you travel in a moment (button, or R), so the first one waits for the second.
- **Nothing is lost:** touch glowing coral to make it your home. When the last life goes you wake up there with everything you had. The fish is saved in the browser under `inkfish2:sea`.
- **Loading:** the map is 22 pieces of 64. Pieces within 60 are fetched, those farther than 100 are dropped, so at most 4 are held. A worker shapes the rock, and the page puts up one thing a frame. A region's animals are made when you first come near, and its pictures leave the graphics chip when you are far away.
- **Code:** `src/sea/`. `openSea.ts` and `farSea.ts` are the content, `piece.ts` and `stream.ts` load it, `region.ts` holds the animals, `seaSession.ts` runs it.
- **Checks:** `test/openSea.test.ts` (seams, reach by size, saves), `dev/bots/sea.mjs` (swims through, counts frames and pieces), `dev/bots/seaFar.mjs` (the two far regions, sizes by place, a feast), `dev/bots/seaPace.mjs` (how long growing takes; FROM=city for the last size), `dev/bots/seaAlive.mjs` (nothing pops up in the picture, flyers keep their size, no empty water), `dev/bots/seaGiants.mjs` (GIANT=reefback, oldeel, hailback or warden), `dev/bots/seaWonders.mjs` (PART=sights, or PART=rest for night, events and book), `dev/bots/seaSkills.mjs` (thawing, healing, pause while loading), `dev/bots/seaWake.mjs` (waking far away on a slow connection), `dev/bots/seaGates.mjs` (rune stones, waking and travelling).
- **Story, chosen by the owner on 2026-12-28: "The sea is alive". All of it is built, with the fifth biome and the ending, awaiting the owner's playtest.** (Turned down: a broken light in four pieces, too common; a lost mother, too much like Finding Nemo.)
  - **Goal from the start:** find out what makes the slow, deep thump everyone hears. Each giant you wake makes it stronger and sends light through its region.
  - **Characters**, one per region, each with a funny wrong idea about the sound and one special item to find: Shelly the snail (thunder; a shell horn), Moss the turtle (the trees grow; a singing seed), Pebble the baby seal (the ice snores; an ice pipe), Tock the crab (his clock runs on it; the clock hand). One unique item each, never "bring ten". It swims beside you and cannot be lost. One or two short lines in a bubble, no windows. One line on the screen says what is next, a gold dot shows where.
  - **Secret:** it is a heartbeat. The map zooms out, and the map you have been filling in is the inside of one huge sleeping creature. The four items play the song that wakes it, and its eye opens.
  - **Ending:** "I was a small fish once. I ate, and I grew." A tiny coral grows on your back and the first little fish moves in. Then credits, and you can swim on.
  - **Fifth biome (owner: it must fit in, and arcade and Together will use it too):** place kept right of the Sunken City, in the chest and head of the creature. Approved by the owner: the Heart, where the secret comes out (rose and gold light, soft walls that breathe; every beat sends a wave that carries you, opens gates and lights hidden things; ride it, never time it). Arcade and Together call it something like "The Warm Deep" and must not give the secret away. Order: reef story, the other three, the fifth biome, the ending.
  - **Built (`tale.ts` words and rules, `talk.ts` in the water, `floating.ts`, `landmark.ts`):** a thump every 9 seconds with a swell of light, louder with every giant, two beats from the third on. Shelly sits near the start; her horn lies by her Snail House behind the size 3 crystals; she blows it, the sea answers, she sends you to the Reef Giant; after its farewell the whole reef thumps. Found in any order it still works. The story has the goal line and the big gold dot, unless you are at a job of the region; what a pearl rain shows is pink. Kept in the save as `tale`. Moss stands under the Old Trees (seed by the Seed Ring, size 6), Pebble at the Broken Cliffs (pipe by the Ice Organ, size 6), Tock in the Lamp Streets (clock hand by the Star Clock, size 7). Nobody talks through rock. Sounds: `dev/audio/thump.py`. Bots: `dev/bots/seaTale.mjs` for Shelly (EARLY=1 for the other order), `seaTellers.mjs` for the others (WHO=1 to 3).
  - Test picture of the creature with the real map inside: `dev/art/creature/` (`creature.png` as generated, `reveal-five.png` with the map; the pink light is only a place holder).
- **They use what you bring (owner, 2026-12-28: nothing hangs in the water):** what you carry is a badge under the goal, "You carry the ...", and a shimmer round your fish. Shelly blows the horn, Pebble the pipe, the seed sings on Moss's shell, the clock hand runs on Tock's back (`figures/holding.ts`). They play again softly at every second thump while you are near. They are solid (owner, 2026-12-28; lines called `firm` in `shapes.ts`, bot `seaFirm.mjs`). Hunters keep away while somebody tells the story, and no crab walks there. Bot: `seaHolds.mjs`.
- **Voices (2026-12-28):** every line is spoken, one voice each, ElevenLabs `eleven_v4`: Shelly is Nan, Moss is Michael Moody, Pebble is Alfwyn, Tock is Alan Ace, the one at the end is John, The Elder. `dev/audio/voices.py` cuts one long take per speaker into `src/audio/voice/` and writes `voiceTimes.ts`; `voices.ts` finds the clip of a line, and a test asks for one for every line. A changed line needs a new take. The music steps back while somebody speaks. Nobody says the same to you twice within 90 seconds.
- **The Heart and the ending (`warmDeep.ts`, `warmHeart.ts`, `warmTale.ts`, `ending.ts`):** behind the Throne Room; petals open on the beat, the four small pearls circle the heart, the map draws back and shows what the sea is. Bot: `seaHeart.mjs` (`PART=way`, `pearls`, `end`).
- **Four great pearls open the ending (owner, 2026-12-28: the items of the four tellers were not understood there).** Each of the four halls remembers one sea: its colour, plants and tiny fish. In its middle a great pearl sleeps, and each is woken in its own way, none of them by timing: lead three little ones home (reef), chase a light that tires (forest), dash into the ice three times (ice), swim round it three times (city). Beads round the pearl show how far you are. Awake, the hall is full of its colour, a tiny shoal comes out, and one small pearl lights up at the last petals. All four open them. Old saves keep what they had. `warmHalls.ts` (plain rules), `pearlJobs.ts`, `greatPearls.ts`, `wallGarden.ts`. The rock is coloured in the shader (`HUES` in `engine/sea.ts`), and fewer big fish cross the view here (`CALM` in `region.ts`).
- **Characters have round bodies (owner, 2026-12-28: flat ones are not good enough).** `src/sea/figures/`: `shapes.ts` has the parts measured on the photo in its own pixels, `loft.ts` puts a skin round them, `figure.ts` moves them. The photo is laid on from the camera's own side (`turn`), and the far side wears the near side turned over, so a figure can turn round through the front. Limbs swing, eyes are balls that look at you. `dev/art/creature/bodies.py` takes the photo apart into layers, so no flipper is painted on the shell behind it. Look at them from all sides with `dev/bots/figures.mjs`. The four items are made the same way. Sights, gates and rune stones are still carved fronts.
- **Borders (owner, 2026-12-28: no straight line, no fish that vanish):** over 34 units to each side of a border (`MIX`, `shareOf` in `openSea.ts`) the rock turns into the next in ragged patches (`meets` in `sea.ts`), ledges carry plants of both, the far picture and the light fade over, and the small fish are shared out by the same number. A fish only leaves once it is out of sight. Bot: `dev/bots/seaBorder.mjs` (BORDER=0 to 2).
- **Saving:** a sea explored to the last corner stays under 48 KB, and the account takes 64 (a test checks it). On the device every moment, and with the progress of the account every 45 seconds and on leaving. Two copies of one fish are put together (`mergeSea`). "New fish" in the pause menu asks first, and puts the old fish aside under `inkfish2:sea:before`; `born` keeps an old copy from another device from coming back.
- **Still open:** whether it is fun, how it runs on a real phone, playing it with friends. Chapter 5 stays promised to early buyers, whatever happens here.

## On the site (2026-12-24)

- `src/index.ts` is the game for the site, `dev/page.ts` the page for working on it (`?free` plays without the full game, `?noshop` where nothing may be sold).
- Chapters 2 and 3 are in `content/`, which only the server reads; owners get them from `/api/content/inkfish2` and `src/levels/paid.ts` checks them.
- $4.99 once. **Early buyers get chapters 4 and 5 at no extra cost (owner, 2026-12-24)**; the offer and the game page say so. Playing with friends is free.
- Progress of a signed-in player is saved to the account and merged: finished levels, pearls and choices from both devices stay.
- **Phones see the sea closer** (`src/logic/view.ts`), because the fish were too small there.
- **Released 2026-12-25** (owner). The day is in `apps/web/src/data/games.ts` and `changelogEntries.ts`.
- Rooms need a single server. Messages need the `VAPID_*` keys and relay the `TURN_*` keys (README).
- The cover and the icon are frames of the game (cover: `dev/bots/coverGiant.mjs`, icon: `dev/bots/cover.mjs`).

## Known gaps

- Playing with friends works on real phones and between two countries (owner, 2026-12-30), but was only tried with two players, not yet with three to six.
- Prey have no opening mouth.
- Three of the small fish are recoloured copies of the player's photo.
- The skin stretches for a moment as a fish turns.

## Next

1. Owner plays the ten hunts with a friend, without talking, and one puzzle level (6 or 16). v1.11.0 was released before people had tried them: only bots have.
2. Owner plays levels 14 to 20 (are the eels fair, and is the Old Eel clear without help?) and 21 to 30 (is luring under an icicle clear, does sliding feel good, is the freezing water fair, is it clear how to beat the Hailback?).
3. Try it on a mid-range Android phone and an iPhone.
4. Chapter 5, with its own biome, skills and fishes.

## Open decisions

- None about the name: it is **InkFish 2: Glowing Sea** (owner, 2026-12-24). InkFish is the most played game, and the subtitle says it stands on its own.
- The same levels in 3D, or new ones.

## Promo videos

- **Listing clip:** `OUT=<folder> node dev/bots/clip.mjs party` films a round of bots as the two best players see it, `… solo 1` films a level (after `pnpm build`). The cut for Foundplay is `promo/inkfish2-gameplay.mp4`.

- `games/inkfish2/dev/promo` makes YouTube Shorts from the game's real 3D sea: 1080 × 1920, 30 fps, no source file of the game changed. First one: `foodchain3d` (2026-12-26), a test of how these graphics do on YouTube.
- `node dev/promo/snap.mjs <dir> "short=foodchain3d" 0 5.5 audio` saves frames and the sound; `node dev/promo/record.mjs --only <part of name>` writes `promo/<name>.mp4`. Both need Chrome, ffmpeg and the graphics chip; they stop if Chrome falls back to software.
- Every frame is a pure function of the loop time. So fish are posed by `actors.ts` instead of `pose()`, sparks come from `sparks.ts` instead of the game's pool, and `sea3d.ts` calls `place.update` with 0 seconds and sets by hand what the game eases (daylight, the far picture, the surface at night).
- Place an eater with `byLips`: you give the spot where its lips are, and the bite lands there. A `gape` above 1 opens wider than in the game, up to about 1.7.
- The game's mouth lining is a few flat sheets, fine from the side only. For close-ups `giveMaw` (`maw.ts`) swaps it for a closed cave that starts on the lips, and takes the flat fin sheet out of the head.
- The clock of plankton and light ripples must jump back one loop somewhere: do it while the picture is dark (here inside the throat), never at the seam.
- A new short is a folder with `beats`, `story`, `camera`, `words`, `audio` and `render`, plus one line in `main.ts` and one in `record.mjs`, and a test like `test/promoFoodChain3d.test.ts`.
