# InkShadow quality slice (2026-12-10, polish pass and Flint redo 2026-12-11)

One Cellars room as a real Phaser 4 scene, to test whether we can reach top-tier action-platformer art (Dead Cells level) with our own look: cool ink-blue/teal ambient, warm amber lantern, violet ink for foes.

## Run it

```
pnpm --filter @16bitink/inkshadow dev          # vite root = games/inkshadow/dev, port 5185
open http://localhost:5185/art-slice/          # play
open http://localhost:5185/art-slice/?demo=1   # scripted clip: run, jump to the ledge, cast, jump the gap, call the shadow
```

Other flags: `?x=330&y=256&face=right` start position (`y` = feet; surfaces are 448 floor, 256 upper slab, 352 ledge/plateau), `?ratx=1150`, `?grade=0` turns the colour grade off (for comparison).

Keys: A/D or arrows move, W/Up/Space jump, Shift/K roll, J/U cast Spark, E call a shadow pool in reach, R restart.

Rebuild the assets from `raw/` after changing a download: `python3 dev/art-slice/tools/build.py`.
Screenshots: `node dev/art-slice/shot.mjs http://localhost:5185/art-slice/ [name=query@seconds ...]` (system Chrome via playwright-core).
Clip: `node dev/art-slice/record.mjs http://localhost:5185/art-slice/ [seconds=8] [skip=1.6]` writes `shots/demo.mp4` (Playwright video, trimmed by ffmpeg; `skip` drops the opening run).
If 5185 is busy, run `npx vite dev --port 5287` from games/inkshadow and use that port (the shots here were made on 5287).

## Resolution, tiles and character size

Native 960x540, `zoom: 2` (1920x1080), `pixelArt`, `roundPixels`, positions rounded every frame.
Tiles are **32 px**: the room is 60x17 cells and the PixelLab sidescroller tileset at 32 px costs 1 generation.

**Flint (engine numbers):** frames are **192x192**; the standing idle is **88 px tall** (ear tips to toes, box rows 91–179) and **28 px wide** across the robe; its opaque box is **65 px** wide with the staff held at his side and the tail; feet on row **178** (origin y = 179/192), head column **96** (origin x = 0.5). The slice's hitbox is 28x84 (`actors.ts`). So he is just under 3 tiles tall.
**Rat:** frames 112x112, body 68x51, feet on row 98.
All of these are written to `assets/anims.json` (`flint` / `rat`: `size`, `feet`, `head`, `box`, `body`), and the game reads them from there.

## How the look is built

| Layer | Scroll | What | Lit |
|---|---|---|---|
| backdrop + far | 0 / 0.25 | dark fill, cool haze glow, the arcade unit tiled seamlessly, hanging rock spires as a vault | no (tinted lighter/bluer: aerial perspective) |
| haze | screen | dark blue planes between far, mid and play | - |
| mid | 0.6 | pillars, cell gate, bookshelf, sealed rune door (own teal glow), potion niche, two cages | **yes**: normal maps, tinted dark (`COLOR.mid`), so candles, the lantern and the crystals light the back wall |
| rays | 0.8 | two cool light shafts from the vault | additive |
| play | 1 | the rock (corner-Wang set, mirrored variants, ragged edges, moss hanging off lips, cracks, interiors fading toward dark but still readable), 24 props, Flint, the rat | yes, normal maps |
| fx | 1 | dust motes, candle embers, teal motes, fog banks, the Spark, hit bursts, halos | additive / painted |
| front | 1.35 | near-black rock spires, a pillar, chains, roots, barrel/crate/sack shapes with a thin cool rim (Glow) | no (ink fill + rim) |

**Colour grade** (`grade.ts`, camera filters, before the vignette):
1. bloom: a bright-pass colour matrix (cut 0.6), blurred, added back at 0.5, so flames, the lantern, the crystals and the Spark spill light;
2. split tone: a palette ramp (ink-blue, teal-slate, amber, cream) mapped from brightness and soft-lit over the frame at 0.55;
3. lift ×1.18 and saturation +0.35, so the mid tones open up instead of sinking to black.

**Lights** (Phaser 4 Lights, `maxLights` 16):
- Flint's lantern: warm, follows the belt lantern's pixels frame by frame (the staff orb is excluded).
- Candles on the upper slab and the stool, and the hanging lamp.
- Teal: the rune stone, a crystal cluster on the ledge, the spellbook and the crystals.
- Three cool floor fills low in the room, so the floor body reads as stone.
- The Spark, its hit flash and the shadow pool.

**Characters:**
- Each character draws a lit copy and an unlit copy over it at 20–30%. Flint's lit copy is tinted down, so his own lantern shapes him without burning out the white fur.
- The rat's single held idle pose breathes in code.

**Glow filters:** the Spark, the hit burst, the rat's violet aura and eyes, the pool and the bound shadow's rim.

## Polish pass (2026-12-11)

Fixes for the weak points of the first pass:

**1. Too dark and muddy.**
- Added the camera grade above (bloom, split tone, lift).
- Bigger and stronger light pools, with a new teal pool on the ledge.
- Floor fills, plus a gentler interior fade (min 22% instead of 6%): the floor body shows cobbles.
- The bottom ink band is 22 px instead of 46.
- The mid layer is now lit with normal maps instead of fake spill only.

**2. Snowy ledges.**
- New tileset: dark slate with a moss lip. Its grass-green is pulled toward the slice's teal in the build.
- Each tile is drawn either as itself or as its mirrored Wang twin, so the 32 px pattern no longer repeats in a row.
- The build adds moss strands under every overhang, tufts on the lips and cracks in the faces, using the tileset's own colours.
- Roots and a chain anchor are placed under the slabs.

**3. Characters small, effects thin.**
- Flint is now 90 px tall in 192 frames, from the approved design (staff, belt lantern, satchel, black-tipped tail).
- The rat was remade leaner and snarling.
- The Spark is two painted PixelLab VFX sheets (bolt loop + hit burst with violet ink drops), replacing the code diamond and its dotted particle trail.

**Normal maps.** Level, background and rat maps are derived offline from the art (`tools/normals.py`: rounded edge pillow + the art's own light and dark as bumps). Since the Flint redo, Flint's maps are PixelLab lite maps (see below). The props keep their PixelLab maps.

**How the 90 px Flint was made:**
1. A new 128 px Pro Flash character came out with a 70 px body and without the staff.
2. A free majority-vote rescale of the approved 96 px Flint to 90 px (`tools/rescale.py`, kept in `raw/flint90/start_old.png`) was used as the custom start frame for six pixminimax clips on that 128 px character.
3. PixelLab redrew every frame on a clean grid.

The build aligns every clip on the idle's feet and head, because PixelLab sizes each clip's canvas around its own motion. Jump frames are seated on their own lowest pixel, since the physics already moves him.

## Flint redo (2026-12-11, owner approved the slice as the Cellars base)

**Idle (8 frames):** the staff is held at his side, below and behind the head, so the orb no longer covers the face. The start frame (`raw/flint_redo/start_staffback.png`) is cut from cast frame 2 of the approved 90 px Flint, so it is a crisp model-drawn frame and not the rescale. pixminimax redrew all 8 frames from it.

**Run (16 frames, one loop):**
- pixminimax gives an 8-frame stride cycle whatever frame count is asked. `run12` (12 frames) = 2 start frames + one 8-frame cycle + 2 repeats. Two more tries (`runloop`, `runslow`) came back the same way.
- So the run is two different 8-frame cycles that start on the same pose: `run12` frames 2–9, then `runslow` frames 0–7. `runslow` was animated from `run12` frame 2 (uploaded as its start frame), so its frame 0 is pixel-identical. Each cycle hands over to the other without a seam, and every other stride differs a little (the orb swings forward in one cycle and stays close in the other).
- Played at 14 fps (1.14 s per loop).
- Run frames are seated on their own lowest pixel, like the jump. `run12` dips its feet up to 10 px below its start pose, which sank him into the floor.
- Small speed-line dashes in `run12` frames 4, 6 and 10 are cleared in the build: Flint frames drop opaque islands of 40 px or fewer that are apart from the body (`drop_strays`).

**Frame counts:** idle 8, run 16, cast 8, roll 8, hurt 4, jump 8 (52).

**Flint's normal maps (PixelLab lite):**
- The build packs Flint's aligned 192 px frames into two GIFs: `raw/flint_normals/pack0.gif` (idle + run + cast, 32 frames) and `pack1.gif` (roll + hurt + jump, 20 frames). All frames share one palette, so the transparent index is the same in every frame.
- One `create_normal_map` lite call per pack returns a strip (`pack*_n.png`).
- The build cuts each strip back per animation and masks it to each frame's opaque pixels. When a strip is missing, the build falls back to the offline map.

## Assets and PixelLab ids

### Flint redo (current for Flint's idle, run and normals)

| Asset | Tool | id |
|---|---|---|
| Idle 8f (staff at his side), start frame `upload:cebe9211-bcb4-4381-9d8a-e82199791924` (`raw/flint_redo/start_staffback.png`) | animate_character pixminimax | group db270600-d0b8-4f4f-b665-ab17f8e01e9b (`idle2`) |
| Run 12f from the same start frame (frames 2–9 used) | animate_character pixminimax | group e269b371-620c-4aee-a5a7-659effe892cd (`run12`) |
| Run loop try, start and end = `run12` frame 2 (`upload:9577ddf8-7765-4ad6-b97a-335d1fb052b3`, `raw/flint_redo/start_run.png`); not used: a 4-frame cycle repeated | animate_character pixminimax | group ab75ffe4-1b24-4ba2-bc3a-c9dd436a75e4 (`runloop`) |
| Run slow-motion try from `run12` frame 2 (frames 0–7 used) | animate_character pixminimax | group cef272a4-62bf-4b5b-a7cd-9a882ba5b2ab (`runslow`) |
| Normal strip pack0 (idle, run, cast; 32f) | create_normal_map lite | job ce04b165-3c6a-4bb7-ba59-2f086cdc2c2e (upload 70254d15-203a-4f7c-9fbb-ffcaf7886d6a) |
| Normal strip pack1 (roll, hurt, jump; 20f) | create_normal_map lite | job 76b8348c-7e0e-4c36-8b08-9dc1058d79e5 (upload c85ff49e-8025-40b2-b36c-aad0ed1c183a) |
| (wasted) the first two normal strips: my GIF export gave each frame its own palette, so most frames came out fully opaque | create_normal_map lite | jobs 94fcf5b0-d3f3-4f69-9f70-2fb21eef0d82, 67494a59-9513-4f92-836e-dfd026e7d10e |

Redo generations: **4.4 of the 5 approved** (balance 4913 before, 4908.6 after):

| Item | Generations |
|---|---|
| idle2 | 1 |
| run12 | 1 |
| runloop (unused) | 1 |
| runslow | 1 |
| Normal maps (2 + 2 wasted, 0.1 each) | 0.4 |


### Polish pass (current, except Flint's idle, run and normals)

| Asset | Tool | id |
|---|---|---|
| Flint 128 canvas (used as the animation host; its own rotations are not used) | create_character_pro_flash 128x128 | 871b3768-4042-4ad6-b0a0-0bd8ba8b8025 |
| Flint idle 8f / run 8f / cast 8f / roll 8f / hurt 4f / jump 8f (west, flipped for east; start frame `upload` of `raw/flint90/start_old.png`) | animate_character pixminimax | groups d2fd3e9a-a49e-4780-8465-4e4dfe2bcf2a, 3ff2b5c6-2c23-41e6-a60a-7972889ec19d, 20125b05-4ce0-4bf0-880a-a150b9f85b5f, f1975e6b-49c1-4a4b-b1fe-92e1a845b25d, aaa5119e-4faa-49bc-88a7-af03ee504f38, 31b8ba0e-c9de-4c31-9f7e-2b36a48195ad |
| (unused) image_to_pixelart of the approved Flint at 90 px: came back as a copy with fringe, the free rescale was cleaner | image_to_pixelart | a34cf3b9-c210-4d8e-b81b-e4ece1b8f634 |
| Ink rat v3, lean and snarling (88 px, custom) | create_character_pro_flash | f67b9c07-e139-4448-b297-17b953acc39d |
| Rat walk 8f / attack 8f / hurt 4f (west; idle = the walk's reference pose) | animate_character pixminimax | groups e4cbbe2e-ba63-425a-9ded-402f59b25366, 46a3d016-b132-4484-bf53-d86cfd0c8f19, 9f242217-580c-4513-8d05-de3925f47e8c |
| Slate + moss-lip tileset 32 px | create_sidescroller_tileset standard | 92c3bd7c-a591-4d56-be35-92be97e89521 |
| Spark bolt (66x23, 12f loop) | vfx_workbench (free), My effects | 86d7b11c-f2af-4bdc-b8dc-cb6b72cbf6ed |
| Spark hit (64x61, 9f) | vfx_workbench (free), My effects | aee8a6a8-d8a0-4a73-b590-d07d47b653fc |

Polish generations: **25 of the 25 approved** (balance 4938 before, 4913 after):

| Item | Generations |
|---|---|
| Flint 128 | 8 |
| Rat | 6 |
| Tileset | 1 |
| Rat clips | 3 |
| Conversion | 1 |
| Flint clips | 6 |

### First pass (still used: props and background pieces)

| Asset | Tool | id |
|---|---|---|
| 16 props 48 px (candles, candle, crate, books, spellbook, inkpot, barrel, birdcage, chain, roots, scrolls, lamp, runestone, stool, crystals, sack) | create_1_direction_object (one 16-item call) | a4ddaee4-355d-40b4-996a-8c940712e113, 18e142b5-8b01-4f51-a9a8-8fc345aa6a02, 664bbd80-1bae-49ec-88f6-785732e31730, 17718163-41ce-48e8-9ac7-ef3d1546a3bd, 60316f09-19bf-4ce6-8019-d804326768e5, 7c1f4bc7-2897-4ed3-9e11-0c6d9e43fc93, 9d3d7940-c2b0-4d1d-8c0e-5d9adb18c761, 38fff400-2f80-46f4-8af9-b83b4705fb9e, e0c100e5-b296-43d2-8d4c-831a448582f5, 9e764181-a7e8-490d-a048-71b2eb52acc0, b6e3ed9c-cf26-4c3c-8d64-f8244f69b781, 2040a168-9cad-4b8d-8dca-0e719aa897fa, dd6e1834-b4d4-44d1-ae99-2171f83bbb58, d2f7fd5e-7560-49ad-b419-158ba528cf5f, a3f7ef36-8090-46f8-9c5f-e22e2245a56c, dd6101cb-0c84-4730-80d9-3f93e9eb6a3d |
| Cell gate 192x256 | create_map_object | 98348d69-86c6-4dca-9da0-97751cdd4cad |
| Pillar 80x320 | create_map_object | 4c7ceb8b-a4e3-4539-96da-bbe6714bf9c4 |
| Arcade 400x256 (far wall) | create_map_object | daca0049-b576-4ea7-acd2-a9de5916a712 |
| Bookshelf 128x224 | create_map_object | c9c36cfd-f780-432e-afd3-dd2f74b6bfc0 |
| Hanging cage 128x224 | create_map_object | 11c37230-29f6-425c-8f6c-177dd4d14aad |
| Rock spire 256x160 (vault + front silhouettes) | create_map_object | d3af5fb6-0cbd-457f-b58b-8b93f1944326 |
| Sealed rune door 192x256 | create_map_object | f13443cf-cffb-4cf2-bcb6-5ca39d08710f |
| Potion niche 160x224 | create_map_object | 3282f9e0-2db9-40ec-afdd-c83a4d74795e |
| (replaced) Flint 96 px, the design reference | create_character_pro_flash | 6c25bf56-19a2-4d12-956a-66c67868b7c2 |
| (replaced) ink rat v2 64 px; (rejected) v1 | create_character_pro_flash | 13d04df7-1f47-4b40-81b0-4957eb29dc67; eac3fae0-bd92-4158-bf1b-69ccb43738c4 |
| (replaced) pale-cap cave tileset | create_sidescroller_tileset | 52bfaf67-b252-4c53-b8af-a2399216133a |

PixelLab normal maps still used:
- the props strip 268e3132;
- the arcade, cell gate, pillar and bookshelf (ids in `tools/fetch_normals.sh`).

First-pass generations: 50 of 60 (4988 to 4938).

## Files

- `index.html` and `main.ts`: the scene, input, rat logic; sheets are sized from `anims.json`.
- `config.ts`: palette, surfaces, props, lights.
- `grade.ts`: the colour grade.
- `world.ts`: layers, lights, fog, particles.
- `actors.ts`: Flint controller, grid collision, the rat.
- `fx.ts`: Spark, burst, pool, shadow.
- `hud.ts`, `demo.ts`, `textures.ts` (code FX textures only: fog, gradients, dots, the pool ellipse).
- Tools:
  - `tools/build.py`: raw to assets;
  - `tools/normals.py`: derived normal maps;
  - `tools/decor.py`: moss and cracks from tileset colours;
  - `tools/rescale.py`: the Flint start frame;
  - `tools/contact.py`: frame sheets;
  - `tools/fetch_normals.sh`.
- Folders:
  - `raw/`: PixelLab downloads (`flint90/` with the redo clips `idle2`, `run12`, `runloop`, `runslow`; `flint_redo/` start frames; `flint_normals/` the pack GIFs and PixelLab normal strips; `rat3/`, `tileset2*`, `vfx/` for the polish pass);
  - `assets/`: built files;
  - `shots/`: `explore.png`, `fight.png`, `demo.mp4`.
